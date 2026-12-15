import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const LADDER = [['0', 'عضو جديد'], ['25', 'مشارك'], ['75', 'مساهم'], ['200', 'مرشد'], ['500', 'قدوة']]

test('both rank tables carry the approved ladder at the approved points', () => {
  const tiers = read('src/utils/communityProfile.js')
  const insignia = read('src/components/RankInsignia.jsx')
  for (const [min, label] of LADDER) {
    assert.ok(tiers.includes(`min: ${min}, label: '${label}'`), `communityProfile ${min} ${label}`)
    assert.ok(insignia.includes(`label: '${label}', min: ${min}`), `RankInsignia ${min} ${label}`)
  }
})

test('the 200+ badge follows the rank it belongs to', () => {
  const tiers = read('src/utils/communityProfile.js')
  assert.match(tiers, /top_expert: \{ id: 'top_expert', label: 'مرشد 200\+'/)
  assert.ok(!tiers.includes('خبير 200+'))
})

test('the retired rank words are gone from every screen', () => {
  const retired = ['مشارك نشط', 'دليل مجتمعي', 'خبير رفيق', 'سفير رفيق']
  const hits = []
  const walk = dir => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) { walk(path); continue }
      if (!/\.(jsx?|mjs)$/.test(name)) continue
      const text = readFileSync(path, 'utf8')
      for (const word of retired) if (text.includes(word)) hits.push(`${path}: ${word}`)
    }
  }
  walk(nativeFilePath(new URL('../src', import.meta.url)))
  assert.deepEqual(hits, [])
})

test('place-name data that uses the old words as names is untouched', () => {
  // «هرم» in a Giza district is a place, not a rank: the sweep changes labels, not data files.
  // The offices data is split one file per section under src/data/offices/, with officesDirectory.js
  // assembling them, so the guard reads the whole set rather than one file that may hold no rows.
  const dir = new URL('../src/data/offices/', import.meta.url)
  const files = readdirSync(dir).filter(f => f.endsWith('.js'))
  const offices = read('src/data/officesDirectory.js') + files.map(f => readFileSync(new URL(f, dir), 'utf8')).join('\n')
  assert.ok(files.length > 0, 'the offices data files are there')
  assert.ok(offices.includes('هرم'))
})
