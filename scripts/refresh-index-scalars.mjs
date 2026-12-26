// The opening day, moved at midnight without a read.
//
// `meta.travelDateBuses` and `meta.travelDateTrains` name the day the section OPENS on, and the rule is "today when the
// index holds today" (Ahmed, 22 Dec 2026). The daily read rewrites them, but it starts at 02:30 Cairo and takes ninety
// minutes, so between midnight and the read the file still opened on yesterday although today's sets were sitting in it.
// This script moves the two scalars (and the prose beside them) using the index it already has: no network, no fetch, no
// change to any set, so every sha256 in the file still matches. It is the one writer refreshIndexNotes already is.
//
// Idempotent by construction: it writes only when a field actually changes, so a run on a fresh file does nothing.
import fs from 'node:fs'
import { refreshIndexNotes } from './transport-fetch.mjs'
import { alignOpeningHeaders } from './openingHeaders.mjs'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(name)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}
const file = arg('--file', 'public/data/transport-prices.index.json')
const index = JSON.parse(fs.readFileSync(file, 'utf8'))
const original = JSON.stringify(index)
const before = {
  buses: index?.meta?.travelDateBuses || '',
  trains: index?.meta?.travelDateTrains || '',
  fetchedAtBuses: index?.meta?.fetchedAtBuses || '',
  fetchedAtTrains: index?.meta?.fetchedAtTrains || ''
}
refreshIndexNotes(index)
alignOpeningHeaders(index)
const after = {
  buses: index?.meta?.travelDateBuses || '',
  trains: index?.meta?.travelDateTrains || '',
  fetchedAtBuses: index?.meta?.fetchedAtBuses || '',
  fetchedAtTrains: index?.meta?.fetchedAtTrains || ''
}
const changed = original !== JSON.stringify(index)
if (changed) {
  // The pipeline writes this file with a one-space indent; matching it keeps the commit to the lines that moved.
  fs.writeFileSync(file, JSON.stringify(index, null, 1) + '\n')
}
console.log(JSON.stringify({ file, changed, before, after }))
