// Live census of the paper lines, measured against the bundle the site is actually serving.
// Counts come from the commit that built the served bundle; every line is checked verbatim in that bundle.
import fs from 'node:fs'
import { BUILTIN } from './src/data/services.js'
import { VARIANTS } from './src/data/variants.js'
import { classifyPaper, PAPER_FEES } from './src/utils/paperGuide.js'

const corpus = fs.readFileSync(process.argv[2], 'utf8')
const norm = s => String(s || '').replace(/\s+/g, ' ').trim()
const byId = new Map(BUILTIN.map(s => [s.id, s]))
const collect = (rows, sid) => rows.map(d => ({ sid, t: norm(typeof d === 'string' ? d : d && d.text) })).filter(r => r.t)
const all = [...BUILTIN.flatMap(s => collect(s.docs || [], s.id)), ...Object.entries(VARIANTS).flatMap(([id, l]) => l.flatMap(v => collect(v.docs || [], id)))]
const distinct = new Map()
for (const r of all) if (!distinct.has(r.t)) distinct.set(r.t, { sid: r.sid })

const NON_DOC = new Set(['copy', 'self', 'data', 'note'])
const out = []
for (const [text, { sid }] of distinct) {
  const cls = classifyPaper(text, sid)
  const issuer = cls.serviceId ? byId.get(cls.serviceId) : null
  const table = cls.serviceId ? PAPER_FEES[cls.serviceId] : null
  const authority = cls.authority || null
  let state = 'open'
  if (NON_DOC.has(cls.kind)) state = 'not_a_document'
  else if (table && table.rows.length) state = 'published'
  else if (authority && String(authority.fee || '').trim()) state = 'published'
  else if (issuer && Array.isArray(issuer.fees) && issuer.fees.some(f => f && /\d/.test(String(f.price || '')))) state = 'published'
  else if (issuer && Array.isArray(issuer.fees) && issuer.fees.some(f => f && (f.verdictText || f.price))) state = 'verdict_no_tariff'
  else if (cls.looked) state = 'verdict_no_tariff'
  out.push({ sid, text, state, kind: cls.kind || '', live: corpus.includes(text) })
}
const count = k => out.reduce((a, r) => { a[r[k]] = (a[r[k]] || 0) + 1; return a }, {})

// What a reader sees on the service page: the checklist denominator is the documents that are not conditional.
const docsPerService = BUILTIN.map(s => {
  const docs = (s.docs || []).map(d => (typeof d === 'string' ? { text: d } : d || {}))
  const required = docs.filter(d => !d.optional && !d.if)
  return { id: s.id, docs: docs.length, counted: required.length, source: norm(s.docsSource || '').slice(0, 40), liveSource: s.docsSource ? corpus.includes(norm(s.docsSource)) : null }
})
console.log(JSON.stringify({
  rows: out.length,
  by_state: count('state'),
  by_kind: count('kind'),
  in_live_bundle: out.filter(r => r.live).length,
  missing: out.filter(r => !r.live).map(r => r.text.slice(0, 40)),
  services_with_docsSource: docsPerService.filter(d => d.source).map(d => d.id),
  docsSource_live: docsPerService.filter(d => d.source && d.liveSource === true).map(d => d.id),
  docsSource_not_live: docsPerService.filter(d => d.source && d.liveSource === false).map(d => d.id),
  split_services: docsPerService.filter(d => ['takaful', 'family-record', 'marital-affairs-poa', 'id-lost'].includes(d.id)),
}, null, 1))
