import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')

test('the four cosmetic names carry the approved family, not the retired crown words', () => {
  const tiers = read('src/utils/communityProfile.js')
  for (const label of ['ذهبي الشمس', 'ذهبي اللهب (VIP)', 'إطار VIP مخفي', 'ذهبي Pro', 'إطار ذهبي Pro']) {
    assert.ok(tiers.includes(`'${label}'`), label)
  }
  for (const word of ['تاج الحضارة', 'تاج السفير', 'تاج VIP', 'تاج Pro']) {
    assert.ok(!tiers.includes(word), word)
  }
})
