// A Google News item's `link` is a news.google.com redirect page, not the publisher's article. A record whose source
// is that redirect is a source the reader cannot check, and it hides the publisher the feed already named in
// <source url="…">. The publisher URL wins; a redirect with no publisher behind it is left empty rather than saved.
export const isNewsRedirect = value => /^https?:\/\/(www\.)?news\.google\.com\//i.test(String(value || '').trim())

export function radarSourceUrl(item) {
  const direct = String(item?.sourceUrl || '').trim()
  if (direct && !isNewsRedirect(direct)) return direct
  const link = String(item?.link || '').trim()
  return isNewsRedirect(link) ? '' : link
}
