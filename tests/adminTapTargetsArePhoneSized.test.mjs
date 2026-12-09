// The panel's own rule is 44px on a phone and denser from sm: up. The 0116 and 0119 passes took the tables,
// the toggles and the sidebar; these were the last small ones left in the dashboard, so this test walks every
// admin screen and fails on any button or select that is still written at a text-xs size with no phone floor.
// ui.jsx is exempt: Button and Segmented carry their own sizes, and the table sort header is deliberately
// excluded below md because tables render as cards there.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const files = [
  ...readdirSync(new URL('../src/admin/', import.meta.url)).filter(f => f.endsWith('.jsx')).map(f => `src/admin/${f}`),
  ...readdirSync(new URL('../src/', import.meta.url)).filter(f => f.startsWith('Admin') && f.endsWith('.jsx')).map(f => `src/${f}`),
].filter(p => p !== 'src/admin/ui.jsx')

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('no dashboard button or select is left under the phone floor', () => {
  const offenders = []
  for (const path of files) {
    const lines = read(path).split('\n')
    lines.forEach((line, index) => {
      for (const match of line.matchAll(/<(button|select)\b[^>]*>/g)) {
        const tag = match[0]
        if (tag.includes('min-h-11') || tag.includes('min-h-[44')) continue
        if (!/py-0\.5|py-1\b|py-1\.5|p-1\b|p-1\.5/.test(tag)) continue
        offenders.push(`${path}:${index + 1} ${tag.slice(0, 90)}`)
      }
    })
  }
  assert.deepEqual(offenders, [])
})

test('a size that only applies from sm: up keeps the desktop density', () => {
  for (const path of ['src/Admin.jsx', 'src/AdminRadar.jsx', 'src/AdminDesk.jsx', 'src/AdminAudience.jsx', 'src/AdminPromos.jsx']) {
    const src = read(path)
    assert.match(src, /min-h-11/, `${path} carries the phone floor`)
    assert.match(src, /sm:min-h-(9|0)/, `${path} resets it on desktop`)
  }
})
