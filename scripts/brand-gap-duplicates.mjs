// Which of the brands still waiting for a verdict are already in the corpus under another spelling?
//
// The batch guard compares folded names, and folding does not see «Dacco bello» vs «Daco Bello» or
// «Iliaa» vs «Iliada». This pass looks harder — doubled letters collapsed, lookalike Latin letters
// folded, spaces and hyphens gone — and prints each pending token next to the row it may already be.
// A hit is a candidate for an alias, not a verdict: the caller checks the product before it trusts one.
//
//   node scripts/brand-gap-duplicates.mjs          summary + the strongest hits
//   node scripts/brand-gap-duplicates.mjs --all    every hit
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { EGYPT_PRODUCTS_SEED } = await import(path.join(root, 'src/data/productsSeed.js'))
const { mergeProductSources } = await import(path.join(root, 'src/utils/productMerge.js'))
const { findBrandReference, nonBrandToken } = await import(path.join(root, 'src/utils/brandPresentation.js'))
const { canonicalBrandKey } = await import(path.join(root, 'src/data/brandAliases.js'))
const corpus = JSON.parse(fs.readFileSync(path.join(root, 'docs/data/boycott-corpus-2026-12-06.json'), 'utf8'))

const readJson = (f) => { try { return JSON.parse(fs.readFileSync(path.join(root, 'src/data', f), 'utf8')) } catch { return [] } }
const merged = mergeProductSources(EGYPT_PRODUCTS_SEED, [
  ...readJson('productsOffEgypt.json'), ...readJson('productsOffEgypt622.json'), ...readJson('productsOpenFoodFacts.json'),
])
const tokens = new Map()
for (const row of merged) {
  const brand = String(row.brand || '').trim()
  if (!brand) continue
  const key = canonicalBrandKey(brand)
  if (!tokens.has(key)) tokens.set(key, { brand, records: 0, samples: [] })
  const entry = tokens.get(key)
  entry.records++
  const name = String(row.name || row.nameEn || '').trim()
  if (name && entry.samples.length < 2 && !entry.samples.includes(name)) entry.samples.push(name)
}
const pending = [...tokens.values()].filter((e) => !findBrandReference(e.brand) && !nonBrandToken(e.brand))

// A spelling fold that goes past the guard: doubled letters collapse, lookalikes unify, punctuation goes.
const LOOKALIKE = { '0': 'o', '1': 'l', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '9': 'g', '2': 'z' }
function hardFold(value) {
  const base = String(value || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9\u0600-\u06FF]+/g, '')
  if (/[\u0600-\u06FF]/.test(base)) return base.replace(/(.)\1+/g, '$1')
  const unify = base.replace(/[01345789]/g, (d) => LOOKALIKE[d] || d)
  return unify.replace(/(.)\1+/g, '$1')
}
function lev(a, b) {
  if (a === b) return 0
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[b.length]
}
const index = []
for (const row of corpus.rows) {
  if (String(row.action || '').toLowerCase() === 'retire') continue
  for (const value of [row.name, row.display, ...(row.aliases || [])]) {
    if (value) index.push({ fold: hardFold(value), value, row })
  }
}
const hits = []
for (const entry of pending) {
  const k = hardFold(entry.brand)
  if (!k) continue
  let best = null
  for (const item of index) {
    if (!item.fold) continue
    let score = null
    if (item.fold === k) score = 0
    else if (k.length >= 5 && item.fold.length >= 5 && (item.fold.startsWith(k) || k.startsWith(item.fold))) score = 1
    else if (k.length >= 6 && item.fold.length >= 6 && (item.fold.includes(k) || k.includes(item.fold))) score = 2
    else {
      const ratio = lev(k, item.fold) / Math.max(k.length, item.fold.length)
      if (ratio <= 0.22) score = 3 + ratio
    }
    if (score !== null && (!best || score < best.score)) best = { score, ...item }
  }
  if (best) hits.push({ brand: entry.brand, records: entry.records, samples: entry.samples, match: best.value, id: best.row.id, bo: best.row.bo, score: +best.score.toFixed(2) })
}
hits.sort((a, b) => a.score - b.score || b.records - a.records)
console.log('pending brands        :', pending.length)
console.log('with a near match     :', hits.length)
console.log('  same spelling       :', hits.filter((h) => h.score === 0).length)
console.log('  prefix / contains   :', hits.filter((h) => h.score === 1 || h.score === 2).length)
console.log('  small edit distance :', hits.filter((h) => h.score > 2).length)
const show = process.argv.includes('--all') ? hits : hits.slice(0, 40)
for (const hit of show) console.log([String(hit.score).padEnd(5), hit.brand.slice(0, 32).padEnd(33), '->', hit.id.padEnd(12), String(hit.match).slice(0, 34).padEnd(35), hit.bo].join(' '))
