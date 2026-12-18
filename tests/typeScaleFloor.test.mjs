import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const FILES = [
  'src/Admin.jsx',
  'src/admin/ui.jsx',
  'src/admin/AdminNavigation.jsx',
  'src/admin/AdminAudio.jsx',
  'src/admin/AdminAI.jsx',
  'src/admin/AdminServices.jsx',
  'src/admin/AdminGrowth.jsx',
  'src/admin/BarcodeMissesPanel.jsx',
  'src/admin/AdminOverview.jsx'
]
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')

// The floor is 12px. The pattern this test used matched whole numbers only, so a fractional size such as
// text-[9.5px] sat under the floor and passed. The number is parsed here instead, so a fraction cannot hide:
// 9.5, 10.5 and 11.5 are below the floor, 12 and 12.5 are not.
const belowFloor = src => (src.match(/text-\[(\d*\.?\d+)px\]/g) || []).filter(s => Number(s.slice(6, -3)) < 12)

test('no dashboard text is set below the 12px floor', () => {
  for (const f of FILES) {
    const src = read(f)
    const found = belowFloor(src)
    assert.equal(found.length, 0, f + ' still sets ' + found.join(', '))
  }
})

test('the move did not shrink anything else: the smallest dashboard step is text-xs', () => {
  const ui = read('src/admin/ui.jsx')
  assert.match(ui, /text-xs/)
})

test('the product and format names that carry meaning stay in Latin', () => {
  const adm = read('src/Admin.jsx')
  const dict = read('src/admin/adminI18n.js') + read('src/admin/adminI18nInternal.js')
  for (const term of ['Remote Config', 'GitHub Releases', 'Google Play']) {
    // 18 Dec: «Remote Config» now reaches the screen through the dictionary value rather than a literal in Admin.jsx.
    // The rule is that the Latin name reaches a person, so both files count.
    assert.ok(adm.includes(term) || dict.includes(term), term + ' should stay as it is')
  }
})

// R66: the floor is every dashboard surface, not just the files listed above.
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

test('no dashboard file anywhere in src still sets type below the floor', () => {
  const root = nativeFilePath(new URL('../src/', import.meta.url))
  const walk = dir => readdirSync(dir).flatMap(name => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
  const dashboard = walk(root).map(f => f.replaceAll('\\', '/')).filter(f => f.endsWith('.jsx') && /(^|\/)Admin[A-Za-z]*\.jsx$|(^|\/)admin\/[A-Za-z]+\.jsx$|BarcodeMissesPanel\.jsx$/.test(f))
  assert.ok(dashboard.length >= 30, 'expected the dashboard screens, found ' + dashboard.length)
  const bad = []
  for (const f of dashboard) {
    const found = belowFloor(readFileSync(f, 'utf8'))
    if (found.length) bad.push(f.replace(root, 'src/') + ': ' + found.join(', '))
  }
  assert.deepEqual(bad, [])
})

test('the floor holds on the app screens too, not only the dashboard', () => {
  const root = nativeFilePath(new URL('../src/', import.meta.url))
  const walk = dir => readdirSync(dir).flatMap(name => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
  const screens = walk(root).filter(f => f.endsWith('.jsx'))
  assert.ok(screens.length >= 60, 'expected the app and dashboard screens, found ' + screens.length)
  const bad = []
  for (const f of screens) {
    const found = belowFloor(readFileSync(f, 'utf8'))
    if (found.length) bad.push(f.replace(root, 'src/') + ': ' + found.join(', '))
  }
  assert.deepEqual(bad, [])
})
