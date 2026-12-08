// Read-merge of the fever and growth stores with the vitals store (rfq_fam_vitals).
// Vitals owns every numeric reading. The fever store keeps the note and the re-check time as a stub row
// with a vitalId link. Old rows (a temperature typed into the fever store) keep working. Nothing is
// moved or deleted; the readers merge at read time.
import { addReading } from './vitals.js'

const list = v => (Array.isArray(v) ? v : [])
const hasNumber = v => v !== undefined && v !== null && String(v).trim() !== '' && Number.isFinite(Number(String(v).replace(',', '.')))
const isoOf = ms => { const d = new Date(ms); return Number.isNaN(d.getTime()) ? '' : d.toISOString() }
const dayOf = ms => { const d = new Date(ms); return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

// Temperature readings for display and export. Keyed on the vitals id: a stub whose vitalId is present
// in vitals is the same measurement and shows once (from vitals, with the stub's note and re-check time).
// A stub with no number never becomes a reading, even if its vitals row is gone.
export function mergedTemps(fevers, vitals) {
  const stubs = new Map()
  for (const f of list(fevers)) if (f && f.vitalId) stubs.set(String(f.vitalId), f)
  const out = []
  const seen = new Set()
  for (const r of list(vitals)) {
    if (!r || r.type !== 'temp' || !hasNumber(r.v) || seen.has(r.id)) continue
    seen.add(r.id)
    const s = stubs.get(String(r.id))
    out.push({ id: r.id, memberId: r.memberId, temp: String(r.v), at: isoOf(r.at), note: s?.note || r.note || '', remindAt: s?.remindAt || '', vitalId: r.id, fromVitals: true, stubId: s?.id })
  }
  for (const f of list(fevers)) {
    if (!f || !hasNumber(f.temp)) continue
    if (f.vitalId && seen.has(String(f.vitalId))) continue
    out.push({ ...f })
  }
  return out.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
}

// Growth rows. A growth row with a vitalId takes its weight from that vitals row. A vitals weight row
// nobody links to is its own growth row. Old rows keep their own w.
export function mergedGrowth(growth, vitals) {
  const weights = new Map(list(vitals).filter(r => r && r.type === 'weight' && hasNumber(r.v)).map(r => [String(r.id), r]))
  const linked = new Set()
  const out = []
  for (const g of list(growth)) {
    if (!g) continue
    const w = g.vitalId ? weights.get(String(g.vitalId)) : null
    if (w) linked.add(String(w.id))
    out.push(w ? { ...g, w: w.v } : { ...g })
  }
  for (const [id, r] of weights) {
    if (linked.has(id)) continue
    out.push({ id, memberId: r.memberId, date: dayOf(r.at), w: r.v, h: 0, head: 0, vitalId: id, fromVitals: true })
  }
  return out.sort((a, b) => String(b.date).localeCompare(String(a.date)))
}

// Write path for a new temperature. Returns { vitals, fever }. If vitals rejects the number (outside its
// accepted range or not a number) the number stays in the fever row exactly as before, so nothing is lost.
export function newFever({ vitals, memberId, temp, note, remindAt, now = Date.now() }) {
  const id = 'fv_' + now
  const vid = 'v' + now.toString(36) + Math.random().toString(36).slice(2, 6)
  const next = addReading(vitals, { id: vid, type: 'temp', memberId, v: temp, at: now }, now)
  const base = { id, memberId, note, at: new Date(now).toISOString(), remindAt }
  if (!next) return { vitals: list(vitals), fever: { ...base, temp: String(temp).trim() } }
  return { vitals: next, fever: { ...base, vitalId: vid } }
}

// Write path for new growth. Weight goes to vitals; height and head stay in the growth row.
export function newGrowth({ vitals, memberId, date, w, h, head, now = Date.now() }) {
  const id = 'gr_' + now
  const base = { id, memberId, date, h: Number(h) || 0, head: Number(head) || 0 }
  if (!(Number(w) > 0)) return { vitals: list(vitals), growth: { ...base, w: 0 } }
  const vid = 'v' + now.toString(36) + Math.random().toString(36).slice(2, 6)
  const next = addReading(vitals, { id: vid, type: 'weight', memberId, v: w, at: now }, now)
  if (!next) return { vitals: list(vitals), growth: { ...base, w: Number(w) || 0 } }
  return { vitals: next, growth: { ...base, vitalId: vid } }
}
