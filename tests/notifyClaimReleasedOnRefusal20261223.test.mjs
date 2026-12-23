// Independent review, 23 Dec 2026: the campaign key was claimed before anything was sent, but two exits left it
// claimed - the staff-ticket 403 and any failure between the claim and the first send. A claimed key that is never
// given back makes the retry answer 200 { duplicate: true } while nothing ever went out, which is the worst answer
// this endpoint can give: the sender reads "sent" and the person never hears about the reply.
//
// The handler itself cannot run offline (requireStaff needs a live Firebase ID token), so these hold the shape of the
// handler the way the W5-2 test beside them does: the release has to be reachable from the paths that throw.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const src = fs.readFileSync(new URL('../api/notify.js', import.meta.url), 'utf8')
const handler = src.slice(src.indexOf('export default async function handler'))
const index = needle => handler.indexOf(needle)

test('the claim can be given back from outside the try, so a throw can release it', () => {
  const declare = index('let releaseKey = null')
  const started = index('let sendStarted = false')
  const claim = index('const claim = await claimSendKey')
  assert.ok(declare > 0 && started > 0, 'both flags are declared')
  assert.ok(declare < claim, 'the release is reachable before the claim is made')
  assert.ok(started < claim, 'and so is the "a send has started" flag')
  // Set as soon as the claim is accepted, not later: anything that fails after the claim must still be able to release.
  const assigned = index('releaseKey = () => releaseSendKey(base, dsToken, idempotencyKey)')
  assert.ok(assigned > claim, 'the release is bound right after the claim')
  assert.ok(assigned < index('takeNotifyBudget({'), 'before the ceiling, which is the next thing that can refuse')
})

test('the staff-ticket 403 gives the key back before it refuses', () => {
  const refusal = index("return res.status(403).json({ error: 'صلاحية التذاكر تبعت لصاحب تذكرة مفتوحة بس.")
  assert.ok(refusal > 0, 'the refusal is there')
  const before = handler.slice(Math.max(0, refusal - 400), refusal)
  assert.match(before, /await release\(\)/, 'the claim is released before the 403 leaves')
})

test('a failure before the first send gives the key back, and a started send does not', () => {
  const start = index('sendStarted = true')
  const send = index('await sendBatch(')
  assert.ok(start > 0 && send > start, 'the flag is set before the batch')
  assert.ok(send - start < 300, 'and immediately before it, with nothing that can throw in between')
  const tail = handler.slice(handler.lastIndexOf('} catch (e) {'))
  assert.match(tail, /if \(!sendStarted && releaseKey\) await releaseKey\(\)/)
  assert.ok(tail.indexOf('await releaseKey()') < tail.indexOf('serverError(res, e)'), 'released before the error leaves')
})

test('the paths that already released still do', () => {
  for (const marker of ["reason: 'no_devices'", "reason: 'tokens_unavailable'"]) {
    const at = index(marker)
    assert.ok(at > 0, 'missing return: ' + marker)
    assert.match(handler.slice(Math.max(0, at - 400), at), /await release\(\)/, marker + ' releases first')
  }
})

// Same review, the other two findings, kept here because they are the same failure: a screen or a log that cannot
// say what happened.
test('the transit read cleanup invalidates every list it reads', () => {
  const transit = fs.readFileSync(new URL('../src/AdminTransit.jsx', import.meta.url), 'utf8')
  const load = transit.slice(transit.indexOf('const load=async()'), transit.indexOf('\n  useAdminDraftProtection('))
  const read = [...load.matchAll(/loadPage\('(\w+)'\)/g)].map(m => m[1]).sort()
  assert.deepEqual(read, ['reports', 'routes', 'stops'])
  const cleanup = transit.slice(transit.indexOf('return()=>{mounted.current=false'))
  const bumped = cleanup.slice(0, cleanup.indexOf('}')).match(/readEpoch\.current\.(\w+)\+\+/g) || []
  const keys = bumped.map(m => m.match(/current\.(\w+)/)[1]).sort()
  // The mounted flag alone is not enough: a remount sets it back to true, so a read started by the previous mount
  // still lands. The epoch is what discards it, and every list the load reads has to be in it.
  assert.deepEqual(keys, read)
})

test('an unavailable automation job says why in the log, not only in the report', () => {
  const automation = fs.readFileSync(new URL('../api/automation.js', import.meta.url), 'utf8')
  const at = automation.indexOf("logged = entry.ok")
  const tail = automation.slice(at, at + 800)
  assert.match(tail, /\} catch \(e\) \{/, 'the read failure is caught with its error')
  assert.match(tail, /console\.warn\('\[automation\] ' \+ jobId/, 'and named in the log')
  assert.doesNotMatch(automation, /logged = entry\.ok\n      \} catch \{\}/)
})
