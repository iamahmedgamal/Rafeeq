import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// Two surfaces, two audiences. The staff list belongs to the owner and the superadmin, the same pair the rules let
// read the admins collection, so the person who can read it is the person who sees the page. The Pro grant is the
// owner's alone, because it spends a Pro month. A control a staffer cannot use must not be on their screen: a button
// that always fails reads as a broken app, and an empty staff list reads as "there is no staff".

const admin = fs.readFileSync('src/Admin.jsx', 'utf8')
const community = fs.readFileSync('src/AdminCommunity.jsx', 'utf8')
const staff = fs.readFileSync('src/admin/AdminStaff.jsx', 'utf8')

test('the staff tab and screen are shown to the owner and the superadmin, the pair the rules let read the list', () => {
  assert.ok(admin.includes("const top=role==='owner'||role==='superadmin'"), 'top is the owner and the superadmin')
  // Renamed 28 Dec 2026 at Ahmed's request (names must say what the screen does); the pair that may see it is what this
  // asserts, and that is untouched.
  assert.match(admin, /\['staff','مين بيقدر يدخل وإيه','(?:people|users)',top\]/, 'staff tab follows that pair')
  assert.ok(admin.includes("{tab==='staff'&&top&&<AdminStaff actorRole={role} lang={lang}/>}"), 'staff screen follows that pair')
})

test('the staff screen never loads the list for anyone else, so it cannot show an empty list as fact', () => {
  assert.ok(staff.includes("const canSeeStaff=actorRole==='owner'||actorRole==='superadmin'"), 'the screen decides from the role it was given')
  assert.ok(staff.includes('useEffect(()=>{if(canSeeStaff)list(false)},[canSeeStaff])'), 'the list is only fetched for that pair')
  assert.ok(staff.includes('if(!canSeeStaff)return null'), 'nothing renders for anyone else')
})

test('the Pro grant button is only on screen for the owner', () => {
  assert.ok(admin.includes("canGrantPro={role==='owner'}"), 'the owner flag reaches the community tab')
  // 26 Dec 2026: the screen takes four more permission flags (read accounts, edit members, DM members, manage
  // settings); the Pro grant keeps its own flag and still defaults to false, which is what this test is about.
  assert.match(community, /export default function AdminCommunity\(\{ onInspectUser, canGrantPro = false,[^}]*lang = 'ar' \}\)/, 'and defaults to no')
  const calls = community.split('onClick={() => planGrant(uid)}').length - 1
  assert.equal(calls, 1, 'there is exactly one grant button')
  assert.ok(community.includes('{canGrantPro && <button disabled={grantSaving} onClick={() => planGrant(uid)}'), 'and it sits behind the owner flag')
})
