// One name, one row. An alias a second row also claims is how a shipped brand silently stops
// resolving: Freska was claimed by both the Edita row and the Freska row, and Temmy by both Temmy's
// and Temmy's NutriFit, so in each case the alias index resolved the name to nothing and the product
// showed no verdict. The ambiguity rule then hid the defect behind a deliberate-looking outcome.
// This test makes a duplicate claimant a failure with a named list, so the next one is a decision
// someone makes on purpose rather than an accident that ships.
import test from 'node:test'
import assert from 'node:assert/strict'
import { BRAND_ALIASES, normalizeBrandAlias } from '../src/data/brandAliases.js'

// Reviewed exceptions. Each entry is a name two rows legitimately share, and each must say why.
// The index resolves these to nothing on purpose, so they never pick a verdict for either row.
const REVIEWED_SHARED = new Set([
  // هيرو (Hero): the bare Arabic name is shared by Hero Delicia BX309-002 (honey and jams) and Hero
  // Baby BX169-003 (baby food). Owner ruling 6 Dec 2026: a man holding a Hero honey jar types هيرو,
  // so the name resolves to nothing rather than picking a row for him. Latin "Hero" stays unique to
  // Delicia, and Hero Baby keeps its own Latin name.
  'هيرو',
  // Any further entry must say why the name is shared on purpose. The last shared name before this
  // one (شوارزكوف, Schwarzkopf) stopped colliding once a retired row stopped migrating a name that
  // another live row already claimed.
])

test('no name is claimed by two live rows unless it is on the reviewed list', () => {
  const claims = new Map() // folded name -> Set of canonical keys
  for (const [key, aliases] of Object.entries(BRAND_ALIASES)) {
    for (const name of [key, ...aliases]) {
      const folded = normalizeBrandAlias(name)
      if (!folded) continue
      if (!claims.has(folded)) claims.set(folded, new Set())
      claims.get(folded).add(normalizeBrandAlias(key))
    }
  }
  const shared = [...claims].filter(([, keys]) => keys.size > 1).map(([name]) => name).sort()
  const unexpected = shared.filter(name => !REVIEWED_SHARED.has(name))
  assert.deepEqual(unexpected, [], `these names are claimed by more than one row: ${unexpected.join(', ')}`)
  const stale = [...REVIEWED_SHARED].filter(name => !shared.includes(name))
  assert.deepEqual(stale, [], `reviewed shared names that no longer collide: ${stale.join(', ')}`)
})
