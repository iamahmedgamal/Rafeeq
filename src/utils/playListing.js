// Rafeeq's Play listing, in one place.
//
// Two facts live here and nowhere else: the package the app is published under, and the one check that says whether a
// published value is really Rafeeq's own listing. Checked 23 Dec 2026: play.google.com/store/apps/details?id=eg.rafeeq.app
// answers 404, and the dashboard publishes playStoreEnabled:false - so no screen hands out a store address of its own.
// A store link is rendered only when the published settings carry one, and the constant below is never a fallback for
// that: a constant in the code cannot know whether a listing is public.
export const PLAY_PACKAGE = 'eg.rafeeq.app'
export const PLAY_LISTING_URL = `https://play.google.com/store/apps/details?id=${PLAY_PACKAGE}`

// Exactly Rafeeq's listing: the Play origin, the details path, one id, and that id. A short link, a search page or
// another app's page is not it, so it never becomes the store button.
export function isRafeeqPlayListing(value) {
  if (typeof value !== 'string' || !value) return false
  let url
  try { url = new URL(value) } catch { return false }
  return url.origin === 'https://play.google.com' && url.pathname === '/store/apps/details' &&
    url.searchParams.getAll('id').length === 1 && url.searchParams.get('id') === PLAY_PACKAGE
}

// The listing a screen may render, or ''. The published setting decides: switched off, missing or pointing anywhere
// else all resolve to '', and the caller shows what it can honestly show instead.
export function publishedPlayListing(settings) {
  const source = settings && typeof settings === 'object' ? settings : {}
  return source.playStoreEnabled !== false && isRafeeqPlayListing(source.playStoreUrl) ? source.playStoreUrl : ''
}
