import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: nothing a finger has to hit is under 44px. These were 24px and 16px.
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('the community filter row is 44px tall', () => {
  const src = read('src/components/Community.jsx')
  // 9 Dec: the two rows of tag chips became one row of three segments. Same rule (nothing a finger
  // hits is under 44px), new shape: each segment and each option in its panel carries min-h-11.
  assert.equal((src.match(/flex min-h-11 w-full items-center justify-between gap-1 rounded-xl border/g) || []).length, 1, 'the filter segment lost its 44px height')
  assert.equal((src.match(/flex min-h-11 w-full items-center rounded-lg px-2\.5 text-start text-xs font-bold/g) || []).length, 1, 'a filter option lost its 44px height')
  assert.ok(!src.includes("className={'rounded-full px-2.5 py-1 text-xs font-bold "), 'a filter chip is still 24px')
})

test('the skip button in the permissions sheet is 44px tall', () => {
  const src = read('src/components/FirstRunPermissions.jsx')
  assert.match(src, /className="inline-flex min-h-11 items-center px-2 text-xs font-semibold text-slate-500">\{en \? 'Skip for now, open the app' : 'تخطي دلوقتي، افتح التطبيق'\}/)
})
