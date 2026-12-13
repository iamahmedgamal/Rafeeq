// The operators a bus price set actually carries, so a screen never has to name them by hand.
//
// The index holds one set per travel date but no operator list: the operator lives on the rows, and a row is
// only loaded when someone opens its origin. This file is generated from the rows once, and
// tests/transportOperators.test.mjs regenerates it and fails when it drifts, so adding or dropping a set
// updates the count and the names on the screen instead of leaving a sentence that was true in December.
//
// The Arabic names are the operators' own, written the way the app writes them elsewhere; a new operator with
// no name here fails the test rather than reaching the screen in English.
import { readFileSync, writeFileSync } from 'node:fs'

export const NAME_AR = {
  'Go Bus': 'جو باص',
  'Egypt Bus': 'إيجيبت باص',
  'White Bus': 'وايت باص',
  'HighBus': 'هاي باص',
  'Horus': 'حورس',
  'On Time Bus': 'أون تايم',
  'Express El Wadi': 'إكسبريس الوادي',
  'High Jet': 'هاي جيت',
  'Super Jet (Arab Union for Land Transport)': 'سوبر جيت',
}

// Super Jet is left out of the sample sentence on purpose. The original reason was that its rows carried English
// station names only; the 2026-12-14 rows carry the operator's own Arabic names, so that reason no longer holds and
// the exclusion is kept only until the sample copy is decided again. Changing it is a copy decision, not a data one.
export const SAMPLE_EXCLUDED = 'Super Jet (Arab Union for Land Transport)'

export function buildOperators (idx, readChunk) {
  const sets = {}
  for (const date of idx.buses.dates) {
    const seen = new Map()
    for (const o of idx.buses.sets[date].origins) {
      for (const r of readChunk(o.file)) if (!seen.has(r.operator)) seen.set(r.operator, r.operator)
    }
    sets[date] = [...seen.keys()].sort().map(operator => ({ operator, nameAr: NAME_AR[operator] || '' }))
  }
  return { meta: { generatedFrom: 'src/data/transportPrices.index.json', sampleExcluded: SAMPLE_EXCLUDED }, sets }
}

export const fileReader = file => JSON.parse(readFileSync('src/data/transportPrices/bus/' + file, 'utf8'))

if (process.argv[1] && process.argv[1].endsWith('gen-transport-operators.mjs')) {
  const idx = JSON.parse(readFileSync('src/data/transportPrices.index.json', 'utf8'))
  const out = buildOperators(idx, fileReader)
  writeFileSync('src/data/transportOperators.json', JSON.stringify(out, null, 2) + '\n')
  const missing = Object.values(out.sets).flat().filter(o => !o.nameAr).map(o => o.operator)
  console.log('sets:', Object.keys(out.sets).join(', '), 'missing Arabic:', missing.length ? missing.join(', ') : 'none')
}
