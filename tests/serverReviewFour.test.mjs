// Four server findings from the 24 Dec 2026 review, each checked against the file it names.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const suggestions = read('server/_suggestions.js')
const family = read('api/family.js')
const transit = read('api/transit.js')

test('the suggestion row asks whether points were awarded with a number, not a boolean', () => {
  // The same file writes patch.points = { awarded: points, ... } where points is a count, so === true could never
  // be true and the flag guarded nothing.
  assert.doesNotMatch(suggestions, /row\?\.points\?\.awarded === true/, 'the dead comparison is gone')
  assert.match(suggestions, /Number\(row\?\.points\?\.awarded\) > 0/, 'awarded is read as the count it is')
})

test('creating a family answers with a plain message and keeps the Firestore detail in the log', () => {
  assert.doesNotMatch(family, /errTxt\.slice\(0, 120\)\}/, 'the raw upstream text is not put in the response')
  assert.match(family, /console\.error\([^)]*family_create/, 'the upstream text goes to the log instead')
  assert.match(family, /error: 'family_create_failed'/, 'the client gets a code the dashboard translates')
})

test('voting and reporting need a verified email, not just a non-anonymous account', () => {
  const guard = transit.slice(transit.indexOf('Anonymous sessions are free to create'), transit.indexOf('if (action !== \'vote\''))
  assert.match(guard, /emailVerified/, 'the same condition api/family.js requires')
})

test('every cron endpoint compares CRON_SECRET with the shared constant-time helper', () => {
  for (const path of ['api/ip.js', 'api/sync-schools.js', 'api/automation.js', 'server/_dailyPriceBrief.js']) {
    const source = read(path)
    assert.match(source, /secretMatches\(/, `${path} uses secretMatches`)
    assert.doesNotMatch(source, /!==\s*`Bearer \$\{?\w*secret/i, `${path} holds no plain comparison of the bearer secret`)
    assert.doesNotMatch(source, /headers\[['"]authorization['"]\]\s*!==/, `${path} holds no plain comparison of the header`)
  }
})
