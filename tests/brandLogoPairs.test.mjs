// 16 Dec 2026: 105 of the 142 generated ink/white pairs are wired. The other 29 rendered as a solid blob or
// vanished on one surface when measured on the real card surfaces (7up, axa, danone, clear, cadburydairymilk and
// 32 more), so those brands keep their original art with the plate until the art is regenerated., so a mark stays visible on both
// card surfaces (ink on the light card, white on the dark one). This pins the wiring: a brand that names one of the
// pair must name both, and both files must exist in public/brand-logos.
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

test('the generated pairs cover the 105 single-art brands measured safe, not fewer', () => {
  const paired = Object.values(BRAND_LOGOS).filter(v => v.srcLight && v.srcDark)
  assert.ok(paired.length >= 113, `expected at least 113 paired marks, got ${paired.length}`)
  const generated = Object.keys(BRAND_LOGOS).filter(k => (BRAND_LOGOS[k].srcLight || '').includes('/ink-'))
  assert.equal(generated.length, 105)
})
