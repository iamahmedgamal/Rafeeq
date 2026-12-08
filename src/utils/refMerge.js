// Merging a cloud row into the bundled row it came from.
//
// The app ships its data in the bundle and reads the same collections from Firestore on top. Before this helper the
// two were concatenated, so a row edited in the dashboard appeared twice, and a "replacement" dropped every field the
// cloud row happened not to carry. Neither is acceptable for a row a rider reads.
//
// Rules, and they are the whole contract:
// - A cloud row that carries the id of a bundled row is that same record, edited: the fields it brings win, every
//   field it does not carry keeps its bundled value.
// - The merged row is used only when it still passes the same row rules the reader applies to a pack. A merge that
//   fails leaves the bundled row on screen exactly as it was, and the cloud row is not added beside it.
// - A cloud row with no bundled id is an addition, and it is held to the same rules.
export function mergeById(bundled = [], remote = [], { validate } = {}) {
  const cloud = new Map()
  for (const row of remote) {
    if (!row || typeof row.id !== 'string' || !row.id || cloud.has(row.id)) continue
    cloud.set(row.id, row)
  }
  const merged = []
  const claimed = new Set()
  for (const row of bundled) {
    const match = row && typeof row.id === 'string' && row.id ? cloud.get(row.id) : undefined
    if (!match) { merged.push(row); continue }
    claimed.add(row.id)
    const candidate = { ...row, ...match }
    // The cloud row is handed to the rule as well as the merged result: a rule that asks where a field came from
    // cannot answer that from a row that already carries the bundled value.
    merged.push(!validate || validate(candidate, match) ? candidate : row)
  }
  for (const row of remote) {
    if (!row) continue
    if (typeof row.id === 'string' && row.id && claimed.has(row.id)) continue
    if (validate && !validate(row, row)) continue
    merged.push(row)
  }
  return merged
}
