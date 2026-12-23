// Muse review 4b7d7d66 items 10, 16 and 19: a storage read that threw during render, a backup file named for the UTC
// day instead of the person's, and a server diagnostic printed as the screen's own sentence.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const root = new URL('../', import.meta.url)
const read = p => fs.readFileSync(new URL(p, root), 'utf8')

test('the two budget reads cannot take the screen down', () => {
  const src = read('src/components/BudgetPanel.jsx')
  assert.match(src, /useState\(\(\)=>\{try\{return Number\(localStorage\.getItem\('rfq_net_bill'\)\|\|0\)\}catch\{return 0\}\}\)/)
  assert.match(src, /useState\(\(\)=>\{try\{return Number\(localStorage\.getItem\('rfq_mob_bill'\)\|\|0\)\}catch\{return 0\}\}\)/)
  assert.doesNotMatch(src, /useState\(\(\)=>Number\(localStorage\.getItem/)
})

test('the backup is named for the Cairo day', () => {
  const src = read('src/components/DataBackupCard.jsx')
  assert.match(src, /toLocaleDateString\('en-CA', \{ timeZone: 'Africa\/Cairo' \}\)/)
  assert.doesNotMatch(src, /rafeeq-backup-' \+ new Date\(\)\.toISOString\(\)\.slice\(0, 10\)/)
})

test('a refused vote speaks in the screen’s voice, not the server’s', () => {
  const src = read('src/components/CommunityTransit.jsx')
  assert.doesNotMatch(src, /setMsg\(data\.error \|\| tx\('ct-connect-failed'\)\)/)
  assert.match(src, /console\.warn\('\[community-transit\] vote refused:'/)
  assert.match(src, /setMsg\(tx\('ct-connect-failed'\)\)/)
})
