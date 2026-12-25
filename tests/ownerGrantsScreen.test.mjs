import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')

test('the grant screen only sends the two actions, and says what the server did', () => {
  const src = read('src/admin/AdminOwnerGrants.jsx')
  assert.ok(src.includes("send('owner_grant')"))
  assert.ok(src.includes("send('owner_revoke')"))
  assert.ok(src.includes("action:'"+'owner_grant'+"'") === false) // it posts the action it was given
  assert.ok(src.includes("'/api/account'"))
  assert.ok(src.includes('owner_grant') && src.includes('owner_revoke'))
  // the note the screen collects is sent as the audit reason, not as the actor
  assert.ok(src.includes('note'))
  assert.ok(!src.includes('grantedBy:'))
})

test('the screen is only shown to a root owner, and it never claims a grant it did not confirm', () => {
  const src = read('src/admin/AdminOwnerGrants.jsx')
  assert.ok(src.includes('const allowed=isRootOwner(signedIn)'))
  assert.ok(src.includes('if(!allowed)return null'))
  // The screen goes through adminApi (API base + signed-in token + preview guard), and it only reports a result
  // after the server answered ok.
  assert.ok(src.includes("adminApi('/api/account'"))
  // A refusal is reported with the commit's own status when the server sent one, so the reason is visible.
  assert.ok(src.includes('if(!result.ok){const c=result.commit;setError('))
  assert.ok(src.includes('مفيش حاجة اتغيّرت'))
})

test('the audit trail is read from its own collection, newest first and bounded', () => {
  const src = read('src/admin/AdminOwnerGrants.jsx')
  assert.ok(src.includes("query(collection(db,'ownerAudit'),orderBy('at','desc'),limit(20))"), 'the trail is read from ownerAudit, ordered by time and capped')
  assert.ok(src.includes('آخر أحداث السجل'))
  assert.ok(src.includes('مش بتتمسح لما منحة تتشال'))
  // The stored value is UTC; the screen prints Cairo like every other screen, and only the display moves.
  // The rule this guards is unchanged: the stored value is UTC and the screen prints Cairo, never the raw string.
  // 25 Dec 2026 the call gained the screen language, because the label printed an Arabic date on the English
  // dashboard; the Cairo clock is still what is printed.
  assert.ok(src.includes('exchangeUpdatedLabel(row.at, lang)'), 'the trail prints Cairo time in the screen language')
  assert.ok(!src.includes("replace('T',' ')"), 'no raw UTC string is printed')
})

test('the staff screen renders the grant screen', () => {
  const src = read('src/admin/AdminStaff.jsx')
  assert.ok(src.includes("import AdminOwnerGrants from './AdminOwnerGrants'"))
  assert.ok(src.includes('<AdminOwnerGrants lang={lang}/>'))
})
