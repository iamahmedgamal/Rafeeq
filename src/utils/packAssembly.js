// The rule a reader follows when a pack arrives: the app's own bundled file is the floor, and the pack is a
// correction on top of it, never a replacement.
//
// Why this is written down: the transit pack published on 18 Dec carried `rows` and nothing else, and a reader that
// swapped its floor for that body answered with an empty metro, an empty LRT and monorail and an empty train screen.
// The pack now carries the networks as well, but the old body is still what some installs hold, so the floor rule is
// what makes both shapes render the same full screen.
const META_KEYS = new Set(['schemaVersion', 'class', 'version', 'publishedAt'])

// A key that carries nothing is not a correction: an empty section means "the collection had no rows for it", not
// "the owner deleted the data". Only a key with content outranks the floor.
export function hasContent(value) {
  if (Array.isArray(value)) return value.length > 0
  if (value && typeof value === 'object') return Object.keys(value).length > 0
  return value !== undefined && value !== null && value !== ''
}

// Assembles what a screen reads: every floor key, overridden only by a pack key that actually carries content, and
// the pack's rows kept beside it for the readers that merge by id.
export function assembleTransitData(floor = {}, body = {}) {
  const out = { ...(floor && typeof floor === 'object' ? floor : {}) }
  for (const [key, value] of Object.entries(body && typeof body === 'object' ? body : {})) {
    if (META_KEYS.has(key) || key === 'rows') continue
    if (!hasContent(value)) continue
    out[key] = value
  }
  if (Array.isArray(body?.rows) && body.rows.length) out.rows = body.rows
  return out
}
