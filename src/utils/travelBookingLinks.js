import {railKey} from './railJourneySearch.js'

const comparisonCities = new Map([
  ['القاهرة', 'cairo'],
  ['الإسكندرية', 'alexandria'],
  ['الغردقة', 'hurghada'],
  ['شرم الشيخ', 'sharm-el-sheikh'],
].map(([name, slug]) => [railKey(name), slug]))

const supportedPairs = new Set([
  'cairo/alexandria', 'alexandria/cairo',
  'cairo/hurghada', 'hurghada/cairo',
  'cairo/sharm-el-sheikh', 'sharm-el-sheikh/cairo',
])

export function busComparisonLink(from, to) {
  const departure = comparisonCities.get(railKey(from))
  const arrival = comparisonCities.get(railKey(to))
  const pair = `${departure}/${arrival}`
  return supportedPairs.has(pair) ? `https://12go.asia/en/bus/${pair}` : null
}
