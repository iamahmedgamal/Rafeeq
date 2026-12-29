// The boycott verdict on a product, as an editable thing (Ahmed, 21 Dec 2026): the verdict is the part of the catalogue
// that changes every day, and it must reach the app without a new build. It travels as its own document pack -
// `productVerdicts` - keyed by gtin, and the bundled catalogue stays the floor under it.
//
// Everything here is pure: the screen reads a catalogue, produces a document, and hands it to the publisher. Keeping it
// out of React is what lets the rules below be tested without a browser - and the rules are the point:
//  - a row without a gtin, a verdict, a basis or an https page is refused, because a verdict with nothing behind it is
//    an opinion and a row with no gtin can never be applied to a product;
//  - a document smaller than the count the edit started from is refused, because a pack that lost rows would quietly
//    undo verdicts on the phone instead of failing;
//  - every edit carries who made it and when, because these verdicts reach a shopper.
// The two values the catalogue actually carries (measured on public/data/products.json at 2a392af9: `no` 3,713 and
// `yes` 1,379). They are the contract with the device reader, so a third value would need the app to learn it first -
// the screen refuses one instead of writing it and hoping.
export const VERDICT_STATES = Object.freeze(['yes', 'no'])
export const SOURCE_STATUSES = Object.freeze(['explicit', 'absent'])
const GTIN = /^[0-9]{8,14}$/

export const verdictRowProblem = row => {
  if (!row || typeof row !== 'object') return 'row-not-an-object'
  if (!GTIN.test(String(row.gtin || ''))) return 'gtin'
  if (!VERDICT_STATES.includes(String(row.verdict || ''))) return 'verdict'
  if (typeof row.source !== 'string' || !/^https:\/\//.test(row.source)) return 'source'
  if (typeof row.verdictBasis !== 'string' || !row.verdictBasis.trim()) return 'verdictBasis'
  if (row.sourceStatus != null && !SOURCE_STATUSES.includes(row.sourceStatus)) return 'sourceStatus'
  return null
}

// The document the pack publishes. `items` is the name the device reader looks for; `floor` is the count this edit
// started from, and the server refuses a document that came back smaller than it.
//
// A row whose gtin cannot be applied is left out and named in `skipped`, never dropped in silence: the catalogue carries
// 18 rows with a seven-digit code (measured at 2a392af9), and the device's contract is eight to fourteen, so those rows
// stay on the bundled floor where they already are and the screen says how many and why.
export const buildVerdictPack = (items, floor) => {
  const skipped = []
  const kept = []
  for (const row of items) {
    const problem = verdictRowProblem(row)
    if (problem) skipped.push({ gtin: row.gtin || '', brand: row.brand || '', problem })
    else kept.push({ ...row })
  }
  return {
    document: {
      schemaVersion: 1,
      items: kept,
      floor: Number.isFinite(floor) ? floor : items.length,
      count: kept.length,
    },
    skipped,
  }
}
export const verdictDocument = (items, floor) => buildVerdictPack(items, floor).document

// The document a build produces from the catalogue in the repository, for the case where nobody has ever saved an edit
// (29 Dec 2026: the pack had a class, a floor and a validator and no content, because the only writer was the screen).
// It fills the empty case only - a document a person saved is never touched - and it reports the three numbers a reader
// needs: what travelled, what could not, and how many products carry no verdict at all.
export const verdictSeedFromCatalogue = (rows) => {
  const catalogue = Array.isArray(rows) ? rows : []
  // Only the fields a verdict needs travel: the device already carries the catalogue, and the pack is merged over it by
  // gtin. Measured 29 Dec 2026 - whole rows made a 1,763,610-byte document, over Firestore's 1 MiB limit, so the write
  // failed; the five fields a reader applies come to 690,940 bytes and fit both the document limit and the pack's.
  const withVerdict = catalogue
    .filter(row => row && typeof row.verdict === 'string' && row.verdict.trim())
    .map(row => ({
      gtin: row.gtin,
      verdict: row.verdict,
      verdictBasis: row.verdictBasis,
      source: row.source,
      ...(row.sourceStatus ? { sourceStatus: row.sourceStatus } : {}),
    }))
  // The stated floor is what the build could carry, not what the file holds: 18 of the catalogue's verdict rows have a
  // seven-digit code the device refuses, so a floor of "every verdict row" makes a complete pack look short and the
  // publisher refuses it. Build once to learn the count, then state it.
  const carried = buildVerdictPack(withVerdict, 0).document.count
  const { document, skipped } = buildVerdictPack(withVerdict, carried)
  return { document, skipped, withoutVerdict: catalogue.length - withVerdict.length }
}

const stamp = (row, edit, who, when) => ({
  ...row,
  ...('verdict' in edit ? { verdict: edit.verdict } : {}),
  ...('source' in edit ? { source: edit.source } : {}),
  ...('verdictBasis' in edit ? { verdictBasis: edit.verdictBasis } : {}),
  ...('sourceStatus' in edit ? { sourceStatus: edit.sourceStatus } : {}),
  ...('reason' in edit ? { reason: edit.reason } : {}),
  updatedAt: when,
  updatedBy: who,
})

// One product. Returns the new list and the row that changed, so the screen can show what it did and the audit log can
// record it without diffing the whole catalogue.
export function editOne(items, gtin, edit, { who = '', when = new Date().toISOString() } = {}) {
  const at = items.findIndex(row => String(row.gtin) === String(gtin))
  if (at < 0) return { items, changed: null, problem: 'not-in-catalogue' }
  const next = stamp(items[at], edit, who, when)
  const problem = verdictRowProblem(next)
  if (problem) return { items, changed: null, problem }
  const out = items.slice()
  out[at] = next
  return { items: out, changed: next, problem: null }
}

// Every product of one brand. A brand with no rows is a typo, not a no-op: it returns the list untouched and says so,
// because a bulk edit that silently matched nothing looks exactly like one that worked.
export function editBrand(items, brand, edit, { who = '', when = new Date().toISOString() } = {}) {
  const key = String(brand || '').trim()
  if (!key) return { items, changed: [], problem: 'brand-empty' }
  const hits = items.filter(row => String(row.brand || '').trim() === key)
  if (!hits.length) return { items, changed: [], problem: 'brand-not-in-catalogue' }
  const changed = []
  const out = items.map(row => {
    if (String(row.brand || '').trim() !== key) return row
    const next = stamp(row, edit, who, when)
    const problem = verdictRowProblem(next)
    if (problem) return row
    changed.push(next)
    return next
  })
  return { items: out, changed, problem: null }
}

// The audit row. The same shape the rest of the dashboard writes, so one reader shows every change.
export const verdictAudit = ({ gtin, brand = '', before = null, after = null, who = '', when = new Date().toISOString(), kind = 'one' }) => ({
  action: kind === 'brand' ? 'product_verdict_brand' : 'product_verdict',
  gtin: gtin || '',
  brand,
  before: before ? { verdict: before.verdict || '', source: before.source || '', verdictBasis: before.verdictBasis || '' } : null,
  after: after ? { verdict: after.verdict || '', source: after.source || '', verdictBasis: after.verdictBasis || '' } : null,
  by: who,
  ts: when,
})

// The catalogue as verdict rows: only the products that already carry a verdict, which is the set the pack travels with.
export const verdictItemsOf = catalogue => (Array.isArray(catalogue) ? catalogue : [])
  .filter(row => row && row.gtin && row.verdict)
  .map(row => ({
    gtin: String(row.gtin),
    // `name` is not carried: the app already has the catalogue's names, and the extra field took the document from
    // 777,331 bytes to 1,067,133 - over the 900,000 body limit, which would have refused the publish.
    brand: row.brand || '',
    verdict: row.verdict,
    source: row.source || '',
    verdictBasis: row.verdictBasis || row.basis || '',
    ...(row.sourceStatus ? { sourceStatus: row.sourceStatus } : {}),
    // `verifiedAt` stays in the catalogue, not in the pack: 5,092 of them pushed the document to 909,749 bytes, and the
    // device only needs the verdict it applies, not the day we last looked.
  }))
