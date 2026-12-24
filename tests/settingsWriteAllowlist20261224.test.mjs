import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const rules = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
const writeLine = rules.split('\n').find(line => line.includes('allow write: if id in ['))

test('settings client writes are an explicit allowlist, closed by default', () => {
  assert.ok(writeLine, 'the settings write rule is an allowlist')
  assert.ok(!rules.includes('allow write: if !(id in'), 'no denylist write rule is left')
  assert.match(writeLine, /can\('settings'\)/)
  const ids = (writeLine.match(/\[([^\]]*)\]/)[1]).split(',').map(x => x.trim().replace(/'/g, ''))
  assert.deepEqual(ids.sort(), ['app', 'automationJobs'])
})

test('documents the API owns are not client-writable', () => {
  for (const id of ['androidRelease', 'packIndex', 'moderation', 'cairoBusTariff', 'transitFares', 'productVerdicts', 'pricing', 'pro', 'entitlements', 'notificationTemplates'])
    assert.doesNotMatch(writeLine, new RegExp(`'${id}'`), id)
})
