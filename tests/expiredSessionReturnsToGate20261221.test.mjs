import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// 21 December 2026: an expired session on the dashboard looked like «حصل خطأ أثناء التحميل» with every counter reading
// «لسه ما اتقرأش». A person reading that cannot tell they need to sign in again. The three ways a session can be gone -
// no user, a refresh that throws, a 401 from the server - now all end the session, which is what draws the sign-in gate.
const source = fs.readFileSync(new URL('../src/admin/api.js', import.meta.url), 'utf8')

test('every way a session can be gone ends it and says so', () => {
  assert.match(source, /if \(!auth\.currentUser\) return \{ ok: false, status: 401, code: 'signed_out'/, 'no user is a signed-out answer')
  assert.match(source, /catch \{ await endSession\(\); return \{ ok: false, status: 401, code: 'signed_out'/, 'a failed refresh ends the session')
  assert.match(source, /if \(r\.status === 401\) \{ await endSession\(\);/, 'a 401 from the server ends the session')
  assert.match(source, /async function endSession\(\) \{ try \{ await signOut\(auth\) \}/, 'and the session ends with signOut')
})

test('a signed-out answer never reads as a network failure', () => {
  const signedOut = source.match(/'انتهت الجلسة — سجّل الدخول من جديد'/g) || []
  assert.equal(signedOut.length, 3, 'all three paths carry the same sentence')
  assert.doesNotMatch(source, /code: 'unavailable', error: [^}]*انتهت الجلسة/, 'the network message is not reused for a session')
})
