// The two big brand documents on the device. The small version document is read first; a body is downloaded only when its
// hash differs from the one on the device, and the body is checked against that hash before it is used. A body that does not
// match - a publish cut in half, a stale copy, a wrong document - is asked for once more, and if it still does not match the
// app goes back to the shipped files and records why. The shipped files are the source of truth until a body proves itself.
import { useEffect, useState } from 'react'
import { doc, getDocFromServer } from 'firebase/firestore'
import { db } from '../firebase'
import { usePublishedConfig } from './publishedConfig'
import { normalizeBrandAliasesDocument, normalizeBrandLogosDocument, normalizeBrandDataVersion, brandDataHash, brandDataWanted } from './brandDataDocuments.js'
import { setBrandAliasEntries } from '../data/brandAliases.js'
import { setBrandLogoRows } from '../data/brandLogos.js'

const bodyKey = kind => 'rfq_brand_data_' + kind
const stateKey = kind => 'rfq_brand_data_' + kind + '_state'
const normalizeFor = kind => (kind === 'brandAliases' ? normalizeBrandAliasesDocument : normalizeBrandLogosDocument)

export const BRAND_DATA_STATES = Object.freeze(['built', 'cached', 'fresh', 'mismatch', 'error'])

function applyShipped(kind) {
  if (kind === 'brandAliases') setBrandAliasEntries(null)
  else setBrandLogoRows(null)
}
function applyBody(kind, rows) {
  if (kind === 'brandAliases') setBrandAliasEntries(Object.fromEntries(rows.map(row => [row.brand, row.aliases])))
  else setBrandLogoRows(rows)
}

export function useBrandData(kind) {
  const version = usePublishedConfig('brandDataVersion', normalizeBrandDataVersion)
  const [state, setState] = useState('built')
  useEffect(() => {
    let active = true
    const record = next => {
      if (!active) return
      setState(next)
      try { localStorage.setItem(stateKey(kind), next) } catch {}
    }
    const wanted = brandDataWanted(version, kind)
    if (!wanted) { applyShipped(kind); record('built'); return () => { active = false } }
    // A body already on the device that matches the published hash costs no request at all.
    try {
      const stored = JSON.parse(localStorage.getItem(bodyKey(kind)) || 'null')
      if (stored && stored.hash === wanted && Array.isArray(stored.rows) && stored.rows.length) {
        applyBody(kind, stored.rows)
        record('cached')
        return () => { active = false }
      }
    } catch {}
    const read = () => getDocFromServer(doc(db, 'settings', kind)).then(snap => normalizeFor(kind)(snap.exists() ? snap.data() : null))
    const settle = rows => {
      const normalized = rows && Array.isArray(rows.rows) ? rows : null
      if (!normalized) return false
      if (brandDataHash({ rows: normalized.rows }) !== wanted) return false
      try { localStorage.setItem(bodyKey(kind), JSON.stringify({ hash: wanted, rows: normalized.rows })) } catch {}
      applyBody(kind, normalized.rows)
      record('fresh')
      return true
    }
    read()
      .then(rows => settle(rows) || read().then(again => settle(again)))
      .then(ok => { if (!ok) { applyShipped(kind); record('mismatch') } })
      .catch(() => { applyShipped(kind); record('error') })
    return () => { active = false }
  }, [kind, version])
  return state
}
