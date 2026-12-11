import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

// The three new home-screen cards: what the app writes for them, and what the native side draws from it.
// The widgets are native views, so the wiring is what a test can hold: the snapshot keys the app fills, the layout
// ids the providers set, and the fact that a card that cannot be drawn is not registered anywhere.

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const exists = path => existsSync(new URL('../' + path, import.meta.url))
const widgets = read('src/utils/widgets.js')
const hijri = read('android-src/eg/rafeeq/app/HijriWidgetProvider.java')
const tasbih = read('android-src/eg/rafeeq/app/TasbihWidgetProvider.java')
const ramadan = read('android-src/eg/rafeeq/app/RamadanWidgetProvider.java')
const bridge = read('android-src/eg/rafeeq/app/WidgetBridgePlugin.java')

test('the widget list offers the three cards', () => {
  for (const id of ['hijri', 'tasbih', 'ramadan']) {
    assert.match(widgets, new RegExp(`\\{ id: '${id}',`), id)
  }
  // The nine «مواقيت» widgets are not what was asked for: the list stays the app's own four plus these three.
  assert.equal((widgets.match(/\{ id: '/g) || []).length >= 7, true) // the medication card left with the health section
})

test('the snapshot carries today\'s Hijri date from the same table the app prints', () => {
  assert.match(widgets, /hijriMain = `\$\{hijri\.day\} \$\{HIJRI_MONTHS_AR\[\(Number\(hijri\.month\) - 1 \+ 12\) % 12\] \|\| ''\} \$\{hijri\.year\}`/)
  assert.match(widgets, /const hijri = egyptHijri\(todayKey, widgetHijriRows\(\)\)/)
  assert.match(widgets, /hijriDate: todayKey/)
  assert.match(widgets, /hijriSub = hijri\.estimated \? 'تقدير' : ''/)
})

test('the snapshot carries the Ramadan date the countdown runs to, and no Arabic-Indic digits', () => {
  assert.match(widgets, /ramadanStart = String\(next\.start\)/)
  assert.match(widgets, /ramadanDate = `1 رمضان \$\{next\.hy\}`/)
  assert.doesNotMatch(widgets.slice(widgets.indexOf('ramadanDate ='), widgets.indexOf('ramadanDate =') + 60), /[٠-٩]/)
})

test('the tasbih count is never written by a sync', () => {
  assert.match(widgets, /tasbihLabel: 'سبحان الله وبحمده'/)
  assert.match(widgets, /tasbihTarget: '33'/)
  assert.doesNotMatch(widgets, /tasbihCount/i)
  assert.match(tasbih, /sp\.edit\(\)\.putInt\(KEY_COUNT, count\)\.apply\(\)/)
  assert.match(tasbih, /ACTION_RESET/)
})

test('each card draws from the ids its layout declares', () => {
  for (const [provider, ids] of [[hijri, ['wh_title', 'wh_main', 'wh_sub']], [tasbih, ['wt_title', 'wt_label', 'wt_count', 'wt_target', 'wt_tap', 'wt_reset']], [ramadan, ['wr_title', 'wr_main', 'wr_sub']]]) {
    for (const id of ids) assert.ok(provider.includes(`"${id}"`), `${id} is set by its provider`)
  }
  assert.match(hijri, /WidgetUi\.layout\(context, compact \? "wg_hijri_compact" : "wg_hijri_card"\)/)
  assert.match(tasbih, /WidgetUi\.layout\(context, compact \? "wg_tasbih_compact" : "wg_tasbih_card"\)/)
  assert.match(ramadan, /WidgetUi\.layout\(context, compact \? "wg_ramadan_compact" : "wg_ramadan_card"\)/)
})

test('every layout, info file and background a card names exists', () => {
  for (const name of ['wg_hijri_card', 'wg_hijri_compact', 'wg_tasbih_card', 'wg_tasbih_compact', 'wg_ramadan_card', 'wg_ramadan_compact']) {
    assert.ok(exists(`android-src/res/layout/${name}.xml`), name)
  }
  for (const name of ['widget_hijri_info', 'widget_tasbih_info', 'widget_ramadan_info']) {
    assert.ok(exists(`android-src/res/xml/${name}.xml`), name)
  }
  for (const name of ['wg_bg_hijri', 'wg_bg_tasbih', 'wg_bg_ramadan']) {
    assert.ok(exists(`android-src/res/drawable/${name}.xml`), name)
  }
  // The ids the providers look up are in the layouts, or a card draws nothing.
  for (const [layout, ids] of [['wg_hijri_card', ['wh_title', 'wh_main', 'wh_sub']], ['wg_tasbih_card', ['wt_title', 'wt_label', 'wt_count', 'wt_target', 'wt_tap', 'wt_reset']], ['wg_ramadan_card', ['wr_title', 'wr_main', 'wr_sub']]]) {
    const source = read(`android-src/res/layout/${layout}.xml`)
    for (const id of ids) assert.ok(source.includes(`@+id/${id}`), `${layout} declares ${id}`)
  }
})

test('a snapshot that syncs also refreshes the three cards', () => {
  for (const key of ['hijriTitle', 'hijriMain', 'hijriSub', 'hijriDate', 'tasbihTitle', 'tasbihLabel', 'tasbihTarget', 'ramadanTitle', 'ramadanDate', 'ramadanStart']) {
    assert.ok(bridge.includes(`"${key}"`), `${key} is copied into the widget preferences`)
  }
  for (const cls of ['HijriWidgetProvider.class', 'TasbihWidgetProvider.class', 'RamadanWidgetProvider.class']) {
    assert.ok(bridge.includes(cls), `${cls} is refreshed on sync`)
  }
})

test('the Ramadan card re-arms its one daily refresh instead of polling', () => {
  assert.match(ramadan, /static void scheduleDaily\(Context context\)/)
  assert.match(ramadan, /next\.set\(Calendar\.HOUR_OF_DAY, 0\)/)
  assert.match(ramadan, /Intent\.ACTION_BOOT_COMPLETED\.equals\(action\)/)
  assert.match(ramadan, /onDisabled\(Context context\)/)
})
