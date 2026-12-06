// One decision, used by the published-config hook: does an incoming document replace the copy already on the
// device, or does the device keep what it has?
//
// A normalizer may publish a `refused(raw)` predicate. When it says true, the document arrived but nothing usable
// survived validation. That is not the same as the owner publishing an empty document: storing it would blank live
// content until the next TTL, with nothing on screen to show why, and the empty result would then satisfy the
// freshness check and keep the blank copy for hours. A normalizer without the predicate always replaces, so every
// other kind keeps the behaviour it has today.
export function keepStoredPublication(normalize, raw) {
  const refused = normalize?.refused
  return typeof refused === 'function' && refused(raw) === true
}
