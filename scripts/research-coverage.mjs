import { BUILTIN } from '../src/data/services.js'
import { VARIANTS } from '../src/data/variants.js'
import { SERVICE_RESEARCH as R } from '../src/data/serviceResearch.js'
import { matchType } from '../src/utils/serviceTemplate.js'
const lines = []
let matchedTypes = 0, totalTypes = 0
for (const s of BUILTIN) {
  const types = R[s.id]
  if (!types) { lines.push(`${s.id}: NO RESEARCH`); continue }
  const vs = VARIANTS[s.id] || []
  totalTypes += types.length
  const used = new Set(), notes = []
  if (vs.length) {
    for (const v of vs) { const t = matchType(types, v.name, vs); if (t) { used.add(t); matchedTypes++ } else notes.push(`variant «${v.name}» unmatched`) }
    for (const t of types) if (!used.has(t)) notes.push(`type «${t.type}» skipped`)
  } else if (types.length === 1) { used.add(types[0]); matchedTypes++ } else notes.push(`${types.length} types, no variants: skipped (${types.map(t => t.type).join(' / ')})`)
  const miss = f => [...used].filter(t => !f(t)).length
  const emp = []
  const u = used.size
  if (u) {
    const nf = [...used].filter(t => !t.options.some(o => o.feeEgp != null || o.feeRangeEgp)).length, nd = [...used].filter(t => !t.options.some(o => o.duration)).length
    if (nf) emp.push(`fee empty ${nf}/${u}`); if (nd) emp.push(`duration empty ${nd}/${u}`)
    if (miss(t => t.docs.length)) emp.push(`docs empty ${miss(t => t.docs.length)}/${u}`)
    if (miss(t => t.steps.length)) emp.push(`steps empty ${miss(t => t.steps.length)}/${u}`)
    if (miss(t => t.where)) emp.push(`where empty ${miss(t => t.where)}/${u}`)
  }
  lines.push(`${s.id}: applied ${u}/${types.length} types${emp.length ? ' | ' + emp.join(', ') : ''}${notes.length ? ' | ' + notes.join('; ') : ''}`)
}
lines.push(`TOTAL types applied ${matchedTypes}/${totalTypes}`)
console.log(lines.join('\n'))
