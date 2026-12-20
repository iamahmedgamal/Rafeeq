// The name a bus class is shown under.
//
// Ahmed's data owner, 20 Dec 2026: only 4 of the 22 bus classes have an Arabic name the operator itself publishes
// (Go Bus's own site); the rest are officially Latin and stay Latin. The rule is the operator's name or nothing:
// Arabic when it publishes one, the published name exactly as it is when it does not. Inventing a translation is not
// allowed, so a class with no entry here is printed as the source spells it, never guessed at.
//
// The rows carry the class normalized (lowercase, no spaces: "supergod", "5stars"), and the table carries the
// operator's own spelling ("Super Go D"), so both sides are compared through the same normalization.
// The table keeps the data owner's own keys (operator/raw/arabic/status/source/note) so it can be diffed against
// their file without a translation step in between.
// The table itself is imported where it is used (src/components/TransportPrices.jsx), the way transportOperators.json
// already is: this file stays pure so a Node test can pin the rule without a bundler.
const norm = v => String(v == null ? '' : v).replace(/[\s\-_/]+/g, '').toLowerCase()

/** The Arabic name for a class, or the published name unchanged. Pure, so a test can pin the rule. */
export function resolveBusClassName(classes, serviceClass, operator) {
  const raw = String(serviceClass == null ? '' : serviceClass).trim()
  if (!raw) return ''
  const key = norm(raw)
  const op = norm(operator)
  const list = Array.isArray(classes) ? classes : []
  // The operator's own entry first: two operators can publish different Arabic for a name that looks the same.
  const own = list.find(row => row && row.arabic && norm(row.raw) === key && norm(row.operator) === op)
  if (own) return own.arabic
  const any = list.find(row => row && row.arabic && norm(row.raw) === key)
  return any ? any.arabic : raw
}
