// The version card splits one population: every record whose appVersion is readable. Two server counts feed it -
// count(appVersion >= '') for the total, and one equality count per version name - and on production those two
// disagreed (1,242 named against 1,079 in the total), so the bars added up to more than the sentence under them and the
// card looked like it was lying. The split is decided here, without React, and the card prints whatever this returns:
// the parts always add up to the denominator it is given, and a disagreement between the two counts is returned as
// `gap` so the screen can say it in words instead of hiding it in a missing «غير ذلك» row.
export function versionSplit(userCounts, topN = 6) {
  const rows = Array.isArray(userCounts?.versions) ? userCounts.versions : []
  const top = rows.slice(0, topN).map(r => ({ label: 'v' + r.v, value: r.n }))
  const named = top.reduce((a, r) => a + r.value, 0)
  const read = Number.isFinite(userCounts?.withVer)
  const withVer = read ? userCounts.withVer : named
  // The denominator can never be smaller than what the card lists above it.
  const denom = Math.max(withVer, named)
  const rest = denom - named
  return {
    items: rest > 0 ? [...top, { label: 'غير ذلك', value: rest }] : top,
    denom,
    named,
    withVer: read ? withVer : null,
    gap: read ? Math.max(0, named - withVer) : 0,
    read
  }
}
