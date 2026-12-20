#!/usr/bin/env node
/**
 * fix-blue-bus-rows.mjs — Blue Bus rows say where they came from, and name their cities in Arabic.
 *
 * Blue Bus is the one operator read through a distributor (Distribusion's public white-label search), and the rows the
 * 20 December run wrote from it broke four rules the rest of the tree keeps:
 *
 * - `originAr`/`destinationAr`/`stopsAr` held the distributor's city CODES (EGCAI, EGALE, EGHRG), which are not names.
 *   They are the three cities the operator's own site resolves, so the Arabic names come from the app's own vocabulary
 *   for those cities - Cairo, Alexandria, Hurghada - and never from the code.
 * - `sourceUrl` pointed at the distributor's API with the booking partner's number in it. The link a person can open
 *   and check is the operator's own timetable page; the query that produced the price is recorded beside it in
 *   `dataSource`, so the exact read is not lost, it is just not presented as the operator's own page.
 *
 * Nothing else changes: no fare, no time, no day, no row added or dropped. Ahmed, 20 Dec 2026: "Blue Bus يفضل - يتصلح
 * مش يتشال", and the source the screen shows has to be a page a person can open.
 *
 * Usage: node scripts/fix-blue-bus-rows.mjs [--write]
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { stripRetailerId } from '../src/utils/sourceQuery.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIR = path.join(root, 'public', 'data', 'transportPrices', 'bus')
const write = process.argv.includes('--write')

// The operator's own timetable page - the one a person can open and check. Verified live on 20 December 2026
// (200, "Blue Bus Timetable: All Routes and Times").
const TIMETABLE = 'https://booking.bluebus.com.eg/guides/blue-bus-timetable'
// The three cities Blue Bus's own site resolves, named the way the app names them everywhere else.
const CITIES_AR = { EGCAI: 'القاهرة', EGALE: 'الإسكندرية', EGHRG: 'الغردقة' }
const arabic = value => CITIES_AR[value] || value

let files = 0
let rows = 0
let namesFixed = 0
let sourceFixed = 0
const byDay = new Map()

for (const name of readdirSync(DIR).sort()) {
  if (!name.endsWith('.json') || !name.includes('blue-bus')) continue
  const file = path.join(DIR, name)
  const list = JSON.parse(readFileSync(file, 'utf8'))
  let touched = false
  for (const row of list) {
    rows += 1
    const day = row.priceTravelDate || ''
    const stat = byDay.get(day) || { rows: 0, names: 0, source: 0 }
    stat.rows += 1
    if (CITIES_AR[row.originAr] || CITIES_AR[row.destinationAr]) {
      row.originAr = arabic(row.originAr)
      row.destinationAr = arabic(row.destinationAr)
      if (Array.isArray(row.stopsAr)) row.stopsAr = row.stopsAr.map(arabic)
      stat.names += 1
      namesFixed += 1
      touched = true
    }
    if (row.sourceUrl && row.sourceUrl !== TIMETABLE) {
      row.dataSource = stripRetailerId(row.sourceUrl)
      row.sourceUrl = TIMETABLE
      stat.source += 1
      sourceFixed += 1
      touched = true
    }
    byDay.set(day, stat)
  }
  files += 1
  if (touched && write) writeFileSync(file, JSON.stringify(list, null, 1) + '\n', 'utf8')
}

for (const [day, stat] of [...byDay.entries()].sort()) {
  console.log(`${day}  rows=${stat.rows}  Arabic names fixed=${stat.names}  source replaced=${stat.source}`)
}
console.log(`blue bus rows: ${rows} in ${files} file(s)`)
console.log(`Arabic names: ${namesFixed}  source: ${sourceFixed}`)
if (!write) console.log('dry run: nothing written (pass --write)')
else console.log(`wrote ${files} file(s) under public/data/transportPrices/bus`)
