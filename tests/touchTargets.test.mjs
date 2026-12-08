import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: nothing a finger has to hit is under 44px. These were 24px and 16px.
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('the community filter chips are 44px tall', () => {
  const src = read('src/components/Community.jsx')
  assert.equal((src.match(/inline-flex min-h-11 items-center rounded-full px-2\.5 py-1 text-xs font-bold/g) || []).length, 2)
  assert.equal((src.match(/inline-flex min-h-11 items-center gap-1 rounded-full px-2\.5 py-1 text-xs font-bold/g) || []).length, 2)
  assert.ok(!src.includes("className={'rounded-full px-2.5 py-1 text-xs font-bold "), 'a filter chip is still 24px')
})

test('the skip button in the permissions sheet is 44px tall', () => {
  const src = read('src/components/FirstRunPermissions.jsx')
  assert.match(src, /className="inline-flex min-h-11 items-center px-2 text-xs font-semibold text-slate-500">\{en \? 'Skip for now, open the app' : 'تخطي دلوقتي، افتح التطبيق'\}/)
})
