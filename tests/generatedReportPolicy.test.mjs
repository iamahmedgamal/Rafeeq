// A generated file that is committed and never compared with a fresh run drifts in silence. That happened today:
// the committed audit report said "0 missing service links" while the data it describes had 1, because the commit
// that dropped family-record's page link edited src/data/services.js and left the report alone.
//
// The rule, for every generated file in the repo: a check compares the committed file with a fresh generation, and
// that check runs BEFORE the generator in prebuild. If the writer runs first it rewrites the file and erases the
// evidence the check exists to find.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { BUILTIN } from '../src/data/services.js'

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const scripts = pkg.scripts || {}
const order = line => (line || '').split('&&').map(part => part.trim())
const auditScript = readFileSync(new URL('../scripts/audit-data.mjs', import.meta.url), 'utf8')

test('check:audit compares the committed audit report with a fresh generation', () => {
  assert.equal(scripts['check:audit'], 'node scripts/audit-data.mjs --check')
  assert.ok(auditScript.includes('committed !== rendered'), 'the checker compares the file it would write with the file on disk')
  assert.ok(auditScript.includes('process.exit(1)'), 'and it fails the run on a difference')
  assert.equal(scripts['audit:data:check'], 'npm run check:audit', 'the old name still points at the check')
})

test('the audit check runs before the audit rewrites the report', () => {
  const steps = order(scripts.prebuild)
  assert.ok(steps.includes('npm run check:audit'), 'prebuild checks the committed report: ' + scripts.prebuild)
  assert.ok(steps.includes('npm run audit:data'), 'prebuild still writes a fresh report for the build')
  assert.ok(
    steps.indexOf('npm run check:audit') < steps.indexOf('npm run audit:data'),
    'check:audit runs first; audit:data rewrites the file, which would hide the drift the check exists to find'
  )
})

test('every service that shows a fee links the page its numbers come from', () => {
  const withFees = BUILTIN.filter(service => Array.isArray(service.fees) && service.fees.length)
  const noLink = withFees.filter(service => !service.link || !/^https?:\/\//i.test(service.link)).map(service => service.id)
  assert.deepEqual(noLink, [], 'services with fees and no page link: ' + noLink.join(', '))

  const pricedWithoutSource = []
  for (const service of withFees) {
    for (const fee of service.fees) {
      if (fee && fee.price && (!fee.source || !/^https?:\/\//i.test(fee.source))) {
        pricedWithoutSource.push(service.id + ' · ' + fee.price)
      }
    }
  }
  assert.deepEqual(pricedWithoutSource, [], 'fee rows that show a price with no source: ' + pricedWithoutSource.join(', '))
})
