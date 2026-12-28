const fields = ['gold','fx','trains','transport','prayer','products','assistant','government']
const includesOnly = (obj,keys) => obj && typeof obj === 'object' && !Array.isArray(obj)
  && Object.keys(obj).length>0 && Object.keys(obj).every(k=>keys.includes(k))
const instant = value => {
  const date = typeof value === 'string' && /^\d{4}-\d\d-\d\dT.+(?:Z|[+-]\d\d:\d\d)$/.test(value) ? Date.parse(value) : value
  return Number.isSafeInteger(date) && date > 0 && Number.isFinite(new Date(date).getTime()) ? date : null
}
const timeKeys = ['lastSuccessMs','lastFailureMs','expiresMs']

// Read only pre-existing evidence. Never start a provider job from an admin view.
// api/ip.js refresh_prices_cron emits {fx, gold}. Additional source reports use
// the same ok field with optional times and an explicit fallback flag.
export function sourceReport(raw,now=Date.now()) {
  if (!includesOnly(raw,fields)) return null
  const out = {}
  for (const [name,item] of Object.entries(raw)) {
    const price = name==='gold'||name==='fx'
    const allowed = ['ok',...timeKeys,'fallback',...(price?['reason','detail','fetchedAt','generatedAt','retryAtMs']:[])]
    if (!includesOnly(item,allowed) || typeof item.ok !== 'boolean') return null
    if (item.fallback != null && typeof item.fallback !== 'boolean') return null
    const pass = item.lastSuccessMs ?? (name==='fx' ? item.fetchedAt : null)
    const values=[pass,item.lastFailureMs,item.expiresMs]
    if (values.some(v=>v!=null && !instant(v))) return null
    const [success,failure,expires] = values.map(instant)
    if (success>now || failure>now || (item.ok && failure && success && failure>success)) return null
    out[name]={ok:item.ok,success,failure,expires,fallback:item.fallback??null}
  }
  return out
}

// Compare record identifiers and official HTTPS destinations only. Queries,
// fragments, credentials and operator-provided URLs never enter the UI report.
export function linkInventory(services) {
  const entries = {}
  let invalid = 0, missing = 0
  for (const row of services) {
    if (typeof row?.id!=='string' || !/^[a-z0-9_-]{1,90}$/i.test(row.id) || ['__proto__','constructor','prototype'].includes(row.id)) continue
    if (!row.sourceUrl) { missing++;continue }
    try {
      const url = new URL(row.sourceUrl)
      if (url.protocol!=='https:'||url.username||url.password) { invalid++;continue }
      entries[row.id] = url.origin + url.pathname
    } catch { invalid++ }
  }
  return {entries,invalid,missing}
}

export function linkChanges(previous,current) {
  if (!previous || Array.isArray(previous) || typeof previous!=='object' || Object.keys(previous).length > 2000) return null
  const before = Object.entries(previous).map(([id,sourceUrl])=>({id,sourceUrl}))
  if (!before.length || before.some(x=>typeof x.sourceUrl!=='string'||x.sourceUrl.length>2048)) return null
  const clean = linkInventory(before)
  if (Object.keys(clean.entries).length!==before.length) return null
  const ids = Object.keys(current)
  return {
    changed:ids.filter(id=>Object.hasOwn(clean.entries,id)&&clean.entries[id]!==current[id]),
    added:ids.filter(id=>!Object.hasOwn(clean.entries,id)),
    removed:Object.keys(clean.entries).filter(id=>!Object.hasOwn(current,id)).length
  }
}
