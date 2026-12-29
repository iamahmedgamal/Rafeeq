#!/usr/bin/env node
/**
 * prune-past-transport-days.mjs — the published index carries today and tomorrow, and nothing older.
 *
 * A past day cannot be read whole: Blue Bus's engine refuses past dates and High Jet answers 422 "Date must be within
 * the next 90 days". So a past day in the index is a thin day on the screen with no mark saying it is thin - today is
 * marked as running where it is shown, yesterday carries no such mark at all (Ahmed, 20 Dec 2026). The rule itself
 * lives in the writer (prunePastDays in transport-fetch.mjs, called on every write); this script applies it once to the
 * index already published and removes the chunk files nothing names any more.
 *
 * Usage: node scripts/prune-past-transport-days.mjs [--write]
 */
import { readFileSync, writeFileSync, readdirSync, unlinkSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { prunePastDays, refreshIndexNotes } from './transport-fetch.mjs'
import { syncDayCopies } from './dayRecords.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const INDEX = path.join(root, 'public', 'data', 'transport-prices.index.json')
const DIR = path.join(root, 'public', 'data', 'transportPrices')
const write = process.argv.includes('--write')

const before = JSON.parse(readFileSync(INDEX, 'utf8'))
const busBefore = [...(before.buses?.dates || [])]
const trainBefore = Object.keys(before.meta?.sets?.trainsByDate || {})

// This script reads main's own index, so every day in it is a published day: the prune rule keeps a day that was
// never published, and here there is none to keep.
const publishedIndex = JSON.parse(readFileSync(INDEX, 'utf8'))
const index = prunePastDays(publishedIndex, undefined, { publishedDays: new Set(Object.keys(publishedIndex.buses?.sets || {})) })
const busAfter = [...(index.buses?.dates || [])]
const trainAfter = Object.keys(index.meta?.sets?.trainsByDate || {})

const named = new Set()
for (const set of Object.values(index.buses?.sets || {})) for (const o of set.origins || []) if (o?.file) named.add(`bus/${o.file}`)
for (const set of Object.values(index.meta?.sets?.trainsByDate || {})) for (const f of set.files || []) if (f?.name) named.add(`train/${f.name}`)
for (const o of index.trains?.origins || []) if (o?.file) named.add(`train/${o.file}`)

const orphans = []
for (const mode of ['bus', 'train']) {
  const dir = path.join(DIR, mode)
  if (!existsSync(dir)) continue
  for (const name of readdirSync(dir)) if (name.endsWith('.json') && !named.has(`${mode}/${name}`)) orphans.push(`${mode}/${name}`)
}

console.log(`bus days   before: ${busBefore.join(', ')}`)
console.log(`           after : ${busAfter.join(', ')}`)
console.log(`train days before: ${trainBefore.join(', ')}`)
console.log(`           after : ${trainAfter.join(', ')}`)
console.log(`chunk files named by the index: ${named.size}`)
console.log(`chunk files nothing names: ${orphans.length}${orphans.length ? ' -> ' + orphans.slice(0, 6).join(', ') + (orphans.length > 6 ? ', …' : '') : ''}`)

if (!write) {
  console.log('dry run: nothing written or deleted (pass --write)')
  process.exit(0)
}
syncDayCopies(index)
// The prose and the scalar dates describe the days this file carries, so they are re-derived after a prune: a
// prune that leaves them naming the day it just removed is the same defect as a digest taken from another copy.
refreshIndexNotes(index)
writeFileSync(INDEX, JSON.stringify(index, null, 1) + '\n', 'utf8')
for (const rel of orphans) unlinkSync(path.join(DIR, rel))
console.log(`wrote the index and removed ${orphans.length} unreferenced chunk file(s)`)
