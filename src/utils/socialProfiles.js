// One entry per account (Ahmed, 8 Dec): the same account listed twice - «𝕏» and «X», or twitter.com and x.com -
// is one row, and a row that only carries twitter.com is still shown instead of being dropped. Matching is on
// where the link goes, not on the label someone typed, so a rename cannot bring the duplicate back.

const normalise = url => String(url || '').trim().toLowerCase()
  .replace(/^https?:\/\//, '')
  .replace(/^www\./, '')
  .replace(/[?#].*$/, '')
  .replace(/\/+$/, '')
  .replace(/^(twitter\.com|x\.com)(\/|$)/, 'x.com$2')

export const socialKey = url => normalise(url)

export function collapseProfiles(rows) {
  const seen = new Set()
  const out = []
  for (const row of Array.isArray(rows) ? rows : []) {
    const url = String(row?.url || '').trim()
    if (!url) continue
    const key = socialKey(url)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(row)
  }
  return out
}
