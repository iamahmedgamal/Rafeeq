// The version card splits one population: every record whose appVersion is readable. Two server counts feed it -
// count(appVersion >= '') for the total, and one equality count per version name - and on production those two
// disagreed (1,242 named against 1,079 in the total), so the bars added up to more than the sentence under them and the
// card looked like it was lying. The split is decided here, without React, and the card prints whatever this returns:
// the parts always add up to the denominator it is given, and a disagreement between the two counts is returned as
// `gap` so the screen can say it in words instead of hiding it in a missing «غير ذلك» row.
//
// A version no published release carries is not a release name. 2.10.58 was the web bundle's number for a week, never
// a tag and never a release, and it was recorded on 513 installs by a fallback that has since been closed (19 Dec
// 2026). The records stay as they are; the card stops presenting that number as a release the app shipped, and the
// rows that carry it are counted under one «إصدار غير معروف» row instead. A version older than the oldest release the
// list holds is unknown to that list, not unpublished, so it keeps its own label (see beyondReleaseList).
import { isVersionLabel } from './metricCounts.js'
import { beyondReleaseList } from './versionOrder.js'

export const UNKNOWN_VERSION_LABEL = 'إصدار غير معروف'

// 22 Dec 2026: the «older than» sentence counted the raw server list while the bars under it were drawn from this
// split, so the card read «886 من 1,243» over columns that add up to 1,243. The count now comes from the same merged,
// relabelled list this split draws from, before the top-N cut - so it covers the records inside «غير ذلك» too, which
// the drawn items can no longer identify. It is computed here, not from `items`, because `items` has already thrown
// those versions away. Records under «إصدار غير معروف» are not older - they are unknown, and the card says so in its
// own sentence - and a record on the published version or a newer one is not older either.
const versionParts = v => String(v ?? '').split('.').map(n => parseInt(n, 10))
function isOlderThan(v, published) {
  const cur = versionParts(published)
  if (cur.length < 2 || cur.some(Number.isNaN)) return null
  const p = versionParts(v)
  for (let i = 0; i < cur.length; i++) { const x = Number.isNaN(p[i]) ? 0 : (p[i] || 0); if (x !== cur[i]) return x < cur[i] }
  return false
}

export function versionSplit(userCounts, topN = 6, publishedTags = null, publishedVersion = '') {
  const rows = Array.isArray(userCounts?.versions) ? userCounts.versions : []
  const list = Array.isArray(publishedTags) && publishedTags.length ? publishedTags.map(String) : null
  const label = v => {
    const s = String(v ?? '')
    if (!list || !isVersionLabel(s)) return 'v' + s
    return list.includes(s) || beyondReleaseList(s, list) ? 'v' + s : UNKNOWN_VERSION_LABEL
  }
  // Merge after relabelling, keeping the server's own order for equal counts.
  const merged = new Map()
  for (const r of rows) {
    const key = label(r.v)
    merged.set(key, (merged.get(key) || 0) + (Number(r.n) || 0))
  }
  const ordered = [...merged.entries()].map(([name, value]) => ({ label: name, value })).sort((a, b) => b.value - a.value)
  const top = ordered.slice(0, topN)
  // The explanation refers to this row by name, even when its count is small.
  const hiddenUnknown = ordered.slice(topN).find(row => row.label === UNKNOWN_VERSION_LABEL)
  if (hiddenUnknown) top.push(hiddenUnknown)
  const visible = top.reduce((a, r) => a + r.value, 0)
  const named = ordered.reduce((sum, row) => sum + row.value, 0)
  const unknown = merged.get(UNKNOWN_VERSION_LABEL) || 0
  const read = Number.isFinite(userCounts?.withVer)
  const withVer = read ? userCounts.withVer : named
  // The denominator can never be smaller than what the card lists above it.
  const denom = Math.max(withVer, named)
  const rest = denom - visible
  // The numerator for the «older than» sentence: every record in the merged list whose label is a real version below
  // the published one. Unknown labels answer null to isOlderThan and are left out, so the sentence and the row that
  // explains them cannot contradict each other.
  const older = ordered.reduce((a, r) => {
    if (!/^v\d/.test(r.label)) return a
    return isOlderThan(r.label.slice(1), publishedVersion) === true ? a + r.value : a
  }, 0)
  const olderKnown = isOlderThan('0', publishedVersion) !== null
  return {
    older: olderKnown ? older : null,
    items: rest > 0 ? [...top, { label: 'غير ذلك', value: rest }] : top,
    denom,
    named,
    unknown,
    unclassified: denom - named,
    withVer: read ? withVer : null,
    gap: read ? Math.max(0, named - withVer) : 0,
    read
  }
}
