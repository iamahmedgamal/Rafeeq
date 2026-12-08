// Converts a brand patch (updates[] with brand, company, to, reason_en, sources, checkedAt) into dashboard overlay rows.
// Usage: node scripts/brand-patch-to-overlay.mjs patch.json [more.json] > overlay.json
// The tier comes only from the patch field "to". Nothing is decided here, and nothing is published.
// Verdicts inside patch files are untrusted until the owner confirms them; the report lists each row for review.
import { readFileSync } from 'node:fs'
import { brandOverlayRow, normalizeBrandOverlay, brandOverlayDiff } from '../src/utils/brandOverlay.js'
import { BOYCOTT_BRAND_REFERENCE } from '../src/data/boycottBrandReference.js'

const rows = [], report = []
const today = new Date().toISOString().slice(0, 10)
for (const file of process.argv.slice(2)) {
  const patch = JSON.parse(readFileSync(file, 'utf8'))
  for (const update of patch.updates || []) {
    const label = `${patch.patch || file}: ${update.brand}`
    if (update.action !== 'add') { report.push(`SKIP ${label} (action ${update.action})`); continue }
    const row = brandOverlayRow({ brand: update.brand, company: update.company, tier: update.to, source: (update.sources || []).find(u => /^https:\/\//.test(u)), checkedAt: update.checkedAt, note: update.reason_en }, today)
    if (!row) { report.push(`REJECT ${label} (fails overlay validator: tier ${update.to}, source or note)`); continue }
    rows.push(row)
    report.push(`OK ${label} -> ${row.tier} (${(update.sources || []).length} sources in patch, first https one used as source)`)
  }
}
const seen = new Set(), unique = rows.filter(r => { const k = r.brand.toLowerCase(); if (seen.has(k)) { report.push(`DUP ${r.brand} dropped`); return false } seen.add(k); return true })
const overlay = normalizeBrandOverlay({ schemaVersion: 1, rows: unique })
if (!overlay) { console.error(report.join('\n')); console.error('overlay failed validation'); process.exit(1) }
for (const d of brandOverlayDiff(BOYCOTT_BRAND_REFERENCE, [], unique)) report.push(`DIFF ${d.row.brand}: ${d.status}${d.before ? ' (bundled tier ' + d.before.tier + ')' : ''}`)
console.error(report.join('\n'))
console.log(JSON.stringify(overlay, null, 1))
