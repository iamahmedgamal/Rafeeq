// 16 Dec 2026: 76 of the 142 generated ink/white pairs are wired. Muse's ruling: a mark has to identify itself on
// both card surfaces or it keeps its own coloured art, so silhouettes and marks that vanish on one surface are not
// wired and are not regenerated. The other 66 measured broken or were named in the visual review (remax, teva,
// dominos, oreo, ...). The 8 pairs that already existed (abuauf, corona, nutella, ...) are real light/dark art.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { BRAND_LOGOS } from '../src/data/brandLogos.js'

const PUBLIC = path.resolve(import.meta.dirname, '..', 'public')
const has = (url) => fs.existsSync(path.join(PUBLIC, url.replace(/^\//, '')))

test('every brand that names a light mark names the dark one too', () => {
  const half = Object.entries(BRAND_LOGOS).filter(([, v]) => Boolean(v.srcLight) !== Boolean(v.srcDark)).map(([k]) => k)
  assert.deepEqual(half, [])
})

test('both files of every pair exist in public', () => {
  const missing = []
  for (const [key, logo] of Object.entries(BRAND_LOGOS)) {
    if (!logo.srcLight || !logo.srcDark) continue
    for (const url of [logo.srcLight, logo.srcDark]) if (!has(url)) missing.push(`${key}: ${url}`)
  }
  assert.deepEqual(missing, [])
})

test('the generated pairs cover the 67 single-art brands that identify themselves, not fewer', () => {
  const paired = Object.values(BRAND_LOGOS).filter(v => v.srcLight && v.srcDark)
  assert.ok(paired.length >= 75, `expected at least 84 paired marks, got ${paired.length}`)
  const generated = Object.keys(BRAND_LOGOS).filter(k => (BRAND_LOGOS[k].srcLight || '').includes('/ink-'))
  assert.equal(generated.length, 67)
})
