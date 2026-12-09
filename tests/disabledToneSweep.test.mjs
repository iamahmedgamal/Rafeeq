import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

// Ahmed, 9 Dec: a disabled primary button faded with opacity measured rgb(149,193,188) on white, 1.98:1 - the app
// looked broken instead of deliberately off. Rule: a disabled filled button keeps a neutral surface and a readable
// neutral label; opacity fading stays for text/outline buttons that have no fill.
// The two files below belong to another lane (transit) and are fixed there, not here.
const OTHER_LANE = new Set(['src/components/Transit.jsx', 'src/components/RailJourneyFinder.jsx'])
const FILL = /\bbg-(brand|nile|mint|rose|brass|emerald|amber)\b/
const SPAN = /className=(?:"([^"]*)"|\{\s*`([^`]*)`\s*\}|\{\s*'([^']*)'\s*\})/g

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (/\.(jsx|js)$/.test(name)) out.push(full)
  }
  return out
}

test('no filled button fades itself with opacity when disabled', () => {
  const bad = []
  for (const file of walk('src')) {
    const rel = file.split('\\').join('/')
    if (OTHER_LANE.has(rel) || rel.includes('/admin/') || rel.includes('/Admin')) continue
    const src = readFileSync(file, 'utf8')
    for (const m of src.matchAll(SPAN)) {
      const body = m[1] ?? m[2] ?? m[3] ?? ''
      if (!body.includes('disabled:opacity-')) continue
      if (!FILL.test(body)) continue
      if (/disabled:(bg|text)-/.test(body)) continue
      bad.push(rel + ' → ' + body.slice(0, 80))
    }
  }
  assert.deepEqual(bad, [], 'a filled button still fades instead of turning neutral when disabled')
})
