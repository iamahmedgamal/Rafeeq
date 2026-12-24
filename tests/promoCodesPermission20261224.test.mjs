// Independent review of 0d366de9, item 3 (24 December 2026). The promo code buttons were offered to anyone who could
// open the tab, and the server refuses them without the payments permission: a button that is offered and refuses. The
// reads moved with the writes in item 1, so a settings member could not read the codes either.
//
// Each test fails on the code as it stood.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('the promo code buttons and the code list need the permission the server asks for', () => {
  const promos = read('src/AdminPromos.jsx')
  const admin = read('src/Admin.jsx')
  assert.match(admin, /<AdminPromos[^>]*canReadCodes=\{can\(s,'payments'\)\}/, 'the screen is not told who may read the codes')
  assert.match(promos, /canReadCodes/, 'AdminPromos does not take the permission')
  // The list and its two toggles are inside the gated block, and the loader does not fetch without it.
  assert.match(promos, /if\(\(!managePricing&&!canReadCodes\)\|\|inventoryLock\.current\)return/, 'the loader still fetches codes for a member who cannot read them')
  assert.match(promos, /\{canReadCodes&&/, 'the code list renders for a member who cannot read it')
})

