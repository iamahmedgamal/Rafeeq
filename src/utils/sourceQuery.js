// The one place that knows what a price row's source link may and may not carry.
//
// Every bus and train row stores the exact query that produced its price, so a person can see where a number came
// from. Some of those queries were issued with a booking partner's own retailer number. That number belongs to the
// carrier, not to us: it must not be written into the tree and the app must never send it. The rest of the query still
// names the read, so the parameter is removed and everything else is kept exactly as it was.
//
// It lives in a module rather than in the test that checks the data because the import path needs the same rule: a row
// from an engine that only answers with that number has no legitimate source link, and the import has to see that
// before it writes the row, not after a test notices.

const RETAILER_PARAM = /(?:^|[?&])(?:[^=&?#]*\.)?retailerPartnerNumber=[^&]*/gi

export function carriesRetailerId(row) {
  if (!row || typeof row !== 'object') return false
  return /retailerPartnerNumber/i.test(JSON.stringify(row))
}

// Removes the parameter and nothing else: the remaining parameters keep their order, their values and their encoding.
export function stripRetailerId(url) {
  if (typeof url !== 'string' || !url) return url
  const stripped = url.replace(RETAILER_PARAM, match => (match.startsWith('?') ? '?' : ''))
  // A parameter that was the first one leaves "?&" behind; the query is still the same read, so the separator goes.
  return stripped.replace(/\?&/g, '?').replace(/&&/g, '&').replace(/[?&]$/, '')
}
