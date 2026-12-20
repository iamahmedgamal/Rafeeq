#!/usr/bin/env node
/**
 * backfill-bus-row-dates-and-source.mjs — the read DAY in the date field, and the carrier's retailer number gone.
 *
 * Two defects in the bus rows the 20 December 2026 run wrote, both mechanical to correct and neither inventing a fact:
 *
 * 1. `priceFetchedAt` held the moment of the read (`2026-12-20T03:03:39.399Z`) where the price label and routePriceValid
 *    expect a bare day. Every row that run wrote therefore showed no price line at all, and the section's cache key lost
 *    its read date. The day is derived from that same moment in the reader's zone, and the moment moves into
 *    `priceFetchedAtIso` beside it - the same shape the trains already carry (a0f89192).
 * 2. `sourceUrl` carried `retailerPartnerNumber`, the booking partner's number, which sourceQuery says must never enter
 *    the tree. It is removed and the rest of the query is kept exactly as it was.
 *
 * Nothing else changes: no row is added or dropped, no fare, no station, no date of travel. Ahmed, 20 Dec 2026.
 *
 * Usage: node scripts/backfill-bus-row-dates-and-source.mjs [--write]
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { carriesRetailerId, stripRetailerId } from '../src/utils/sourceQuery.js'
import { syncDayCopies } from './dayRecords.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIR = path.join(root, 'public', 'data', 'transportPrices', 'bus')
const write = process.argv.includes('--write')
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/
const CAIRO_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' })

const readDay = value => {
  const text = String(value || '')
  if (ISO_DAY.test(text)) return text
  const when = new Date(text)
  return Number.isNaN(when.getTime()) ? '' : CAIRO_DAY.format(when)
}

const byDay = new Map()
let rowsSeen = 0
let daysFixed = 0
let sourcesFixed = 0
let filesWritten = 0

for (const name of readdirSync(DIR).sort()) {
  if (!name.endsWith('.json')) continue
  const file = path.join(DIR, name)
  const raw = readFileSync(file, 'utf8')
  const rows = JSON.parse(raw)
  const day = (rows.find(row => row?.priceTravelDate) || {}).priceTravelDate || name.slice(4, 8)
  const stat = byDay.get(day) || { files: 0, rows: 0, dayFixed: 0, sourceFixed: 0 }
  let touched = false
  for (const row of rows) {
    rowsSeen += 1
    const at = row.priceFetchedAt
    if (at && !ISO_DAY.test(String(at))) {
      const fixed = readDay(at)
      if (fixed) {
        row.priceFetchedAtIso = row.priceFetchedAtIso || String(at)
        row.priceFetchedAt = fixed
        stat.dayFixed += 1
        daysFixed += 1
        touched = true
      }
    }
    if (carriesRetailerId({ sourceUrl: row.sourceUrl })) {
      row.sourceUrl = stripRetailerId(row.sourceUrl)
      stat.sourceFixed += 1
      sourcesFixed += 1
      touched = true
    }
  }
  stat.files += 1
  stat.rows += rows.length
  byDay.set(day, stat)
  if (touched && write) {
    writeFileSync(file, JSON.stringify(rows, null, 1) + '\n', 'utf8')
    filesWritten += 1
  }
}

// The set-level dates carry the same defect as the rows: the 20 December run wrote the moment of the read into
// fetchedAt/fetchedFrom/fetchedTo. A read stamped on or after the day it is for reads as "not recorded", so the
// section printed no read date and its cache key lost the stamp. The day is derived from the same moment.
const INDEX_FILE = path.join(root, 'public', 'data', 'transport-prices.index.json')
const index = JSON.parse(readFileSync(INDEX_FILE, 'utf8'))
let setDatesFixed = 0
const fixSetDates = entry => {
  if (!entry || typeof entry !== 'object') return
  for (const key of ['fetchedAt', 'fetchedFrom', 'fetchedTo']) {
    const value = entry[key]
    if (!value || ISO_DAY.test(String(value))) continue
    const fixed = readDay(value)
    if (!fixed) continue
    if (key === 'fetchedAt' && !entry.fetchedAtIso) entry.fetchedAtIso = String(value)
    entry[key] = fixed
    setDatesFixed += 1
  }
}
for (const [day, set] of Object.entries(index.buses?.sets || {})) {
  fixSetDates(set)
  fixSetDates(index.meta?.sets?.busesByDate?.[day])
}
fixSetDates(index.meta?.sets?.buses)
if (setDatesFixed && write) {
  syncDayCopies(index)
  writeFileSync(INDEX_FILE, JSON.stringify(index, null, 1) + '\n', 'utf8')
}

for (const [day, stat] of [...byDay.entries()].sort()) {
  console.log(`${day}  files=${stat.files}  rows=${stat.rows}  priceFetchedAt fixed=${stat.dayFixed}  retailer removed=${stat.sourceFixed}`)
}
console.log(`rows read: ${rowsSeen}`)
console.log(`priceFetchedAt: ${daysFixed} row(s), retailer number: ${sourcesFixed} row(s), set-level dates: ${setDatesFixed}`)
if (!write) console.log('dry run: nothing written (pass --write)')
else console.log(`wrote ${filesWritten} file(s) under public/data/transportPrices/bus`)
