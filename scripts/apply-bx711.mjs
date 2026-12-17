import fs from 'fs'
import { A, B } from './data/uae-split.mjs'
const P = '/tmp/main-check/docs/data/boycott-corpus-2026-12-06.json'
const c = JSON.parse(fs.readFileSync(P, 'utf8'))
const byId = new Map(c.rows.map((r) => [r.id, r]))
const day = '2026-12-17'
let flipped = 0
for (const [id, why] of Object.entries(A)) {
  const r = byId.get(id)
  if (!r) { console.log('missing', id); continue }
  const prior = String(r.tier_basis || '').replace(/^\s*NO\.\s*/, '').replace(/^\s*YES\.\s*/, '')
  r.bo = 'yes'
  r.tier = 'owner-ruling'
  r.tierSource = 'transcript'
  r.tier_basis = `YES. factor that decided it: nationality — the company that owns the brand is Emirati (${why}). Ahmed ruled on 17 December 2026 that the UAE is counted with the boycott and that an Emirati company is boycotted (R-18). Ownership evidence: ${prior}`
  r.note = (r.note || '') + ` ${day} (BX711): verdict moved NO -> YES on R-18 — Emirati nationality is a boycott reason (Ahmed, 17 December 2026). Owner and sources unchanged; only the factor the verdict turns on changed.`
  flipped++
}
let annotated = 0
for (const [id, reason] of Object.entries(B)) {
  const r = byId.get(id)
  if (!r) { console.log('missing', id); continue }
  r.note = (r.note || '') + ` ${day} (BX711): not Emirati by origin under R-17, so R-18 does not apply — ${reason} The verdict stays NO.`
  annotated++
}
fs.writeFileSync(P, JSON.stringify(c, null, 1))
console.log('flipped to YES:', flipped, '| annotated and kept NO:', annotated)
