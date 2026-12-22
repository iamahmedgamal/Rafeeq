// A staff row is not a community permission. isStaffOrOwner answered true for any perms value, so a staffer hired to
// review school prices could edit another member's post, skip the edit window, comment on a locked thread, speak as
// «رفيق» with the official badge, mark someone else's answer best and delete their post (independent review, W6a-1).
//
// The community permission is the gate for all of it: perms.community, a superadmin, or the owner.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

import { canSpeakAsOfficial } from '../api/community.js'

const base = 'https://fs.test/projects/p/databases/(default)/documents'
const verified = { uid: 'u_staff', email: 'staff@example.test', emailVerified: true }

const adminDoc = (fields) => ({
  ok: true,
  status: 200,
  json: async () => ({ name: 'projects/p/databases/(default)/documents/admins/staff@example.test', fields })
})

const withFetch = async (handler, run) => {
  const real = globalThis.fetch
  globalThis.fetch = async (url, options) => handler(String(url), options)
  try { return await run() } finally { globalThis.fetch = real }
}

const staffFetch = fields => url => {
  if (url.includes('/ownerGrants/')) return { ok: false, status: 404, json: async () => ({}) }
  if (url.includes('/admins/')) return adminDoc(fields)
  throw new Error('unexpected fetch: ' + url)
}

test('a staffer holding only another permission cannot act in the community', async () => {
  const allowed = await withFetch(staffFetch({ role: { stringValue: 'staff' }, perms: { mapValue: { fields: { tickets: { booleanValue: true } } } } }),
    () => canSpeakAsOfficial(base, {}, verified))
  assert.equal(allowed, false)
})

test('the community permission still can', async () => {
  const allowed = await withFetch(staffFetch({ role: { stringValue: 'staff' }, perms: { mapValue: { fields: { community: { booleanValue: true } } } } }),
    () => canSpeakAsOfficial(base, {}, verified))
  assert.equal(allowed, true)
})

test('a superadmin still can, and an unverified address never does', async () => {
  assert.equal(await withFetch(staffFetch({ role: { stringValue: 'superadmin' } }), () => canSpeakAsOfficial(base, {}, verified)), true)
  assert.equal(await withFetch(staffFetch({ role: { stringValue: 'superadmin' } }),
    () => canSpeakAsOfficial(base, {}, { ...verified, emailVerified: false })), false)
})

test('the moderation actions ask for the community permission, not for any staff row', () => {
  const src = fs.readFileSync(new URL('../api/community.js', import.meta.url), 'utf8')
  // Every place that lets someone act on a row they do not own now asks the community gate.
  for (const marker of [
    "const staffPostOk = await canSpeakAsOfficial(base, fsHeaders, user)",
    "if (post.uid !== user.uid && !staffOk) return res.status(403).json({ error: 'غير مسموح بالتعديل' })",
    "if (post.locked && !staffOk)",
    "if (post.uid !== user.uid && !staffOk) return res.status(403).json({ error: 'صاحب السؤال فقط يحدد أفضل إجابة' })",
    "if (target.uid !== user.uid && !staffOk) return res.status(403).json({ error: 'غير مسموح بالحذف' })"
  ]) assert.ok(src.includes(marker), 'missing: ' + marker)
  // isStaffOrOwner survives only where it relaxes the profile-name requirement, which grants no power.
  const calls = src.split('\n').filter(l => l.includes('isStaffOrOwner(base') && !l.includes('async function'))
  assert.equal(calls.length, 2, 'isStaffOrOwner is left on the two profile-identity checks only')
  for (const line of calls) assert.match(line, /hasProfileIdentity/)
})
