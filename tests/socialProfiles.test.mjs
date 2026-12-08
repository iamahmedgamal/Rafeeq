import { test } from 'node:test'
import assert from 'node:assert/strict'
import { collapseProfiles, socialKey } from '../src/utils/socialProfiles.js'

test('one account is one row, whatever it is called', () => {
  const rows = [
    { name: '𝕏', url: 'https://x.com/rafeeq_eg' },
    { name: 'X', url: 'https://twitter.com/rafeeq_eg' },
    { name: 'Facebook', url: 'https://facebook.com/rafeeqeg' }
  ]
  const out = collapseProfiles(rows)
  assert.equal(out.length, 2)
  assert.equal(out[0].name, '𝕏')
  assert.equal(out[1].name, 'Facebook')
})

test('the same link written two ways is the same account', () => {
  assert.equal(socialKey('https://www.twitter.com/rafeeq_eg/'), socialKey('http://x.com/rafeeq_eg'))
  assert.equal(socialKey('https://x.com/rafeeq_eg?ref=app'), socialKey('x.com/rafeeq_eg'))
  assert.notEqual(socialKey('https://x.com/rafeeq_eg'), socialKey('https://x.com/other'))
})

test('a twitter.com row on its own still shows, and a row with no link is dropped', () => {
  const out = collapseProfiles([{ name: 'Twitter', url: 'https://twitter.com/rafeeq_eg' }, { name: 'X' }, { name: 'Instagram', url: 'https://instagram.com/rafeeqeg' }])
  assert.deepEqual(out.map(r => r.name), ['Twitter', 'Instagram'])
})
