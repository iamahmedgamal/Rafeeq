#!/usr/bin/env node
// Load the Open Food Facts Egypt extract into the Firestore `products` collection.
// DRY RUN BY DEFAULT. Needs firebase-admin plus a service account; the owner runs it, never an agent.
//
//   node open-data-archive/off-egypt-2026-12-15/load-firestore.mjs --sa key.json
//       -> validates the file and reports how many docs would be created or skipped
//   node open-data-archive/off-egypt-2026-12-15/load-firestore.mjs --sa key.json --confirm
//       -> creates the docs that do not exist yet; existing docs are never touched
//   node open-data-archive/off-egypt-2026-12-15/load-firestore.mjs --sa key.json --confirm --overwrite
//       -> also rewrites docs that already exist (this wipes any review fields on those rows)
//
// Doc id = the 14-digit GTIN, the same id the app and the public read path look up.
import fs from 'node:fs'
import path from 'node:path'
import admin from 'firebase-admin'

const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null }
const sa = arg('--sa')
const file = arg('--file') || path.join(path.dirname(new URL(import.meta.url).pathname), 'products-off-egypt.json')
const confirm = process.argv.includes('--confirm')
const overwrite = process.argv.includes('--overwrite')
if (!sa) { console.error('need --sa <service-account.json>'); process.exit(2) }

const rows = JSON.parse(fs.readFileSync(file, 'utf8'))
const seen = new Set()
let bad = 0
for (const r of rows) {
  if (!/^\d{14}$/.test(r.gtin || '') || r.id !== r.gtin || seen.has(r.gtin)) bad++
  seen.add(r.gtin)
}
console.log(`file rows=${rows.length} unique=${seen.size} invalid=${bad} file=${file}`)
if (bad) { console.error('refusing to load a file with invalid or duplicate GTINs'); process.exit(1) }

admin.initializeApp({ credential: admin.credential.cert(JSON.parse(fs.readFileSync(sa, 'utf8'))) })
const db = admin.firestore()
const coll = db.collection('products')

const ids = rows.map(r => r.gtin)
let exists = 0, missing = 0, written = 0
for (let i = 0; i < ids.length; i += 300) {
  const refs = ids.slice(i, i + 300).map(id => coll.doc(id))
  const snaps = await db.getAll(...refs)
  snaps.forEach(s => s.exists ? exists++ : missing++)
}
console.log(`already in Firestore=${exists} missing=${missing} overwrite=${overwrite}`)
if (!confirm) { console.log('dry run: nothing written. Re-run with --confirm to create the missing docs.'); process.exit(0) }

const toWrite = overwrite ? rows : rows.filter(r => true)
let batch = db.batch(), n = 0
for (let i = 0; i < ids.length; i += 300) {
  const chunk = ids.slice(i, i + 300)
  const snaps = await db.getAll(...chunk.map(id => coll.doc(id)))
  const have = new Set(snaps.filter(s => s.exists).map(s => s.id))
  for (const r of rows.filter(x => chunk.includes(x.gtin))) {
    if (have.has(r.gtin) && !overwrite) continue
    batch.set(coll.doc(r.gtin), r)
    written++; n++
    if (n === 400) { await batch.commit(); batch = db.batch(); n = 0 }
  }
}
if (n) await batch.commit()
console.log(`written=${written}`)
process.exit(0)
