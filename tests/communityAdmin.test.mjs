import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { isCommunityAdmin } from '../src/utils/communityAdmin.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const OWNERS = ['iamahmedgamal.ag@gmail.com', 'rafeeqapp.eg@gmail.com', 'ahmedgamalhq@gmail.com']

test('an owner granted through Firestore is a community admin, which the root list alone never said', () => {
  const granted = 'granted.owner@example.test'
  assert.equal(isCommunityAdmin({ email: granted, ownerEmails: OWNERS, grantActive: true }), true)
  // A root address needs no row and no read.
  assert.equal(isCommunityAdmin({ email: OWNERS[0], ownerEmails: OWNERS }), true)
})

test('a revoked owner falls back to the staff record instead of keeping the badge', () => {
  const revoked = 'revoked.owner@example.test'
  assert.equal(isCommunityAdmin({ email: revoked, ownerEmails: OWNERS, grantActive: false, staffExists: false }), false)
  assert.equal(isCommunityAdmin({ email: revoked, ownerEmails: OWNERS, grantActive: false, staffExists: true }), true)
  assert.equal(isCommunityAdmin({ email: 'stranger@example.test', ownerEmails: OWNERS }), false)
  assert.equal(isCommunityAdmin({ email: '', ownerEmails: OWNERS }), false)
})

test('the community screen reads the grant row, in the order the rules use', () => {
  const src = read('src/components/Community.jsx')
  assert.ok(src.includes("getDoc(doc(db, 'ownerGrants', em))"), 'the grant row is read')
  assert.ok(src.includes('grantActive = grant.exists() && grant.data()?.active === true'), 'only an active grant counts')
  assert.ok(src.includes('isCommunityAdmin({ email: em, ownerEmails: OWNER_EMAILS, ownerEmail: OWNER_EMAIL })'), 'root list first, no read')
  // The old shape asked the root list and the staff record only, which is the bug this closes.
  assert.equal(src.includes('if (em === OWNER_EMAIL || OWNER_EMAILS.includes(em)) setIsAdminUser(true)'), false)
})
