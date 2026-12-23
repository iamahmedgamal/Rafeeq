// Independent review, 23 Dec 2026: three reads that could fail without saying so.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const transit = fs.readFileSync(new URL('../src/AdminTransit.jsx', import.meta.url), 'utf8')
const community = fs.readFileSync(new URL('../src/AdminCommunity.jsx', import.meta.url), 'utf8')

test('the read epochs start at zero, so the cleanup cannot count from undefined', () => {
  // `readEpoch.current.routes++` on a key that was never set is NaN, and the next read then counts from 1 again:
  // a ticket number the previous mount already used. Zeroes make the cleanup correct by construction.
  assert.match(transit, /readEpoch=useRef\(\{routes:0,reports:0,stops:0\}\)/)
  assert.doesNotMatch(transit, /readEpoch=useRef\(\{\}\)/)
})

test('a member batch whose email read failed says so instead of showing a blank cell', () => {
  const start = community.indexOf('const readAccounts=async rows=>{')
  const body = community.slice(start, community.indexOf('const openSub=', start))
  assert.match(body, /let failed=false/, 'the failure is recorded')
  assert.match(body, /catch\{failed=true\}/, 'and set when a batch fails')
  assert.match(body, /setAccountsError\(failed\?at\('إيميلات بعض الأعضاء ما اتحمّلتش/, 'and reported to the admin')
  assert.match(body, /setAccountsError\(failed\?[\s\S]*?:''\)/, 'and cleared when the read works')
  assert.match(community, /\{accountsError&&<p role="alert">\{accountsError\}<\/p>\}/, 'the line is on the screen')
})

test('a community tab that fails to open leaves a trace', () => {
  const start = community.indexOf('const openSub=async(key=sub,force=false)=>{')
  const body = community.slice(start, start + 900)
  assert.doesNotMatch(body, /\}catch\{\}/, 'no empty catch on the tab opener')
  assert.match(body, /catch\(e\)\{[\s\S]*console\.warn\('\[community\] ' \+ key/)
})
