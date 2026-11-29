import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('the widgets sheet counts the widgets it lists instead of a hardcoded number', () => {
  const app = read('src/App.jsx')
  assert.match(app, /WIDGET_DEFS\.length/)
  assert.ok(!/أي من الـ \d+ ويدجت/.test(app), 'Arabic sheet text still hardcodes a widget count')
  assert.ok(!/any of these \d+ widgets/.test(app), 'English sheet text still hardcodes a widget count')
})

test('every Android widget provider has a WIDGET_DEFS entry and the other way round', () => {
  const wf = read('.github/workflows/android-apk.yml')
  const providers = new Set([...wf.matchAll(/eg\.rafeeq\.app\.([A-Za-z]+)WidgetProvider/g)].map(m => m[1].toLowerCase()))
  const defs = new Set([...read('src/utils/widgets.js').matchAll(/\{ id: '([a-z]+)'/g)].map(m => m[1]))
  assert.ok(providers.size >= 5, 'providers found: ' + [...providers].join(','))
  for (const p of providers) assert.ok(defs.has(p), `Android provider ${p} has no WIDGET_DEFS entry`)
  for (const d of defs) assert.ok(providers.has(d), `WIDGET_DEFS entry ${d} has no Android provider`)
})
