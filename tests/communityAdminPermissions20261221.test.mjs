// The community endpoint used to decide every admin action with one list, ['tickets', 'settings'], and requireStaff
// reads a list as "any one of these". A support account holding only tickets therefore reached ban, rename, DM and
// purge on members from an endpoint whose own dashboard was hidden from it — the escalation worked precisely because
// nobody could see it. These tests pin the action-to-permission map and the gate that reads it: one action, one box,
// and a token reaches the action only with that box.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { requireStaff } from '../server/_auth.js'
import { STAFF_PERM } from '../api/community.js'
import { ROOT_OWNER_EMAILS } from '../server/_ownerGrants.js'

const [root] = ROOT_OWNER_EMAILS

// One fake Firestore behind the auth check: a staff row per email, no owner grants, nothing else.
const boundary = rows => async (url, init = {}) => {
  const href = String(url)
  if (href.includes('identitytoolkit')) {
    const email = String(init.body ? JSON.parse(init.body).idToken : '').replace('token-', '')
    return { ok: true, json: async () => ({ users: email ? [{ localId: 'uid-' + email, email, emailVerified: true }] : [] }) }
  }
  if (href.includes('ownerGrants/')) return { ok: false }
  const match = href.match(/admins\/([^/?]+)/)
  if (match) {
    const row = rows[decodeURIComponent(match[1])]
    if (!row) return { ok: false }
    const fields = { role: { stringValue: row.role } }
    if (row.perms !== null) {
      fields.perms = { mapValue: { fields: Object.fromEntries(Object.entries(row.perms || {}).map(([key, value]) => [key, { booleanValue: value === true }])) } }
    }
    return { ok: true, json: async () => ({ fields }) }
  }
  return { ok: false }
}

// The same call api/community.js makes for this action, with the same map.
const call = (action, fetcher, email) =>
  requireStaff({ headers: { authorization: 'Bearer token-' + email } }, STAFF_PERM[action] ?? null, { fetcher, communityMod: true })

const refused = async (action, fetcher, email) => {
  const staff = await call(action, fetcher, email)
  assert.equal(staff.ok, false, `${action} was allowed for ${email}`)
  assert.equal(staff.status, 403, `${action} failed with ${staff.status}, not 403`)
}

const allowed = async (action, fetcher, email) => {
  const staff = await call(action, fetcher, email)
  assert.equal(staff.ok, true, `${action} was refused for ${email} (${staff.status || ''} ${staff.error || ''})`)
}

test('a support account with tickets alone reaches the ticket thread and nothing around it', async () => {
  const fetcher = boundary({ 'support@example.test': { role: 'admin', perms: { tickets: true } } })
  await allowed('admin_edit_support_reply', fetcher, 'support@example.test')
  for (const action of ['admin_ban', 'admin_update_user', 'admin_dm_user', 'admin_purge_community_row', 'admin_edit', 'admin_moderate', 'admin_pin_lock', 'admin_review_filtered', 'admin_grant_pro', 'admin_correct_counters', 'admin_referral_backfill', 'admin_cleanup_orphan_notifications']) {
    await refused(action, fetcher, 'support@example.test')
  }
})

test('the community box reaches moderation and not member records, messages or settings', async () => {
  const fetcher = boundary({ 'mod@example.test': { role: 'admin', perms: { community: true } } })
  for (const action of ['admin_ban', 'admin_purge_community_row', 'admin_edit', 'admin_pin_lock', 'admin_moderate', 'admin_review_filtered', 'admin_update_moderation']) {
    await allowed(action, fetcher, 'mod@example.test')
  }
  for (const action of ['admin_update_user', 'admin_verify', 'admin_dm_user', 'admin_grant_pro', 'admin_correct_counters', 'admin_edit_support_reply']) {
    await refused(action, fetcher, 'mod@example.test')
  }
})

test('a community box without tickets reaches the endpoint the screen hides, and that divergence is written down', async () => {
  // The screen (src/utils/communityAdminAccess.js) asks for tickets before it looks at the role or the box, so it hides
  // this record. The server lets it through on the community box alone. The comment in server/_auth.js says so instead
  // of claiming the two audiences match; this test fails if either side changes without the sentence changing too.
  const fetcher = boundary({ 'boxonly@example.test': { role: 'admin', perms: { community: true } } })
  await allowed('admin_ban', fetcher, 'boxonly@example.test')
  const auth = readFileSync(new URL('../server/_auth.js', import.meta.url), 'utf8')
  assert.match(auth, /a record holding the community box\s*\n?\s*\/\/ outright passes through/, 'the comment names the divergence')
  const screen = readFileSync(new URL('../src/utils/communityAdminAccess.js', import.meta.url), 'utf8')
  assert.match(screen, /permissions\.tickets !== true\) return false/, 'the screen still asks for tickets first')
})

test('the users box reaches member records, and only member records', async () => {
  const fetcher = boundary({ 'records@example.test': { role: 'admin', perms: { users: true } } })
  await allowed('admin_update_user', fetcher, 'records@example.test')
  await allowed('admin_verify', fetcher, 'records@example.test')
  await refused('admin_ban', fetcher, 'records@example.test')
  await refused('admin_dm_user', fetcher, 'records@example.test')
  await refused('admin_purge_community_row', fetcher, 'records@example.test')
})

test('the outbound box reaches the direct message, and not moderation', async () => {
  const fetcher = boundary({ 'messages@example.test': { role: 'admin', perms: { outbound: true } } })
  await allowed('admin_dm_user', fetcher, 'messages@example.test')
  await refused('admin_ban', fetcher, 'messages@example.test')
  await refused('admin_update_user', fetcher, 'messages@example.test')
})

test('the settings box reaches the ledgers and the owner-only actions still check the owner inside', async () => {
  const fetcher = boundary({ 'settings@example.test': { role: 'admin', perms: { settings: true } } })
  for (const action of ['admin_grant_pro', 'admin_correct_counters', 'admin_referral_backfill', 'admin_cleanup_orphan_notifications', 'admin_update_moderation']) {
    await allowed(action, fetcher, 'settings@example.test')
  }
  await refused('admin_ban', fetcher, 'settings@example.test')
  await refused('admin_update_user', fetcher, 'settings@example.test')
})

test('a community_mod record with no community box keeps the audience the screen already has', async () => {
  const fetcher = boundary({
    'legacy@example.test': { role: 'community_mod', perms: { tickets: true, analytics: true } },
    'restricted@example.test': { role: 'community_mod', perms: { tickets: true, community: false } },
    'noperms@example.test': { role: 'community_mod', perms: null }
  })
  await allowed('admin_ban', fetcher, 'legacy@example.test')
  // The screen asks for tickets before it asks about the role, so a record with no boxes at all is not the audience.
  await refused('admin_ban', fetcher, 'noperms@example.test')
  // A stored box, even a false one, is an explicit restriction and it wins over the role.
  await refused('admin_ban', fetcher, 'restricted@example.test')
  // The role opens community actions only; settings stay out of reach.
  await refused('admin_grant_pro', fetcher, 'legacy@example.test')
})

test('an owner reaches every action in the map', async () => {
  const fetcher = boundary({})
  for (const action of Object.keys(STAFF_PERM)) await allowed(action, fetcher, root)
})

test('every admin action in the endpoint names its permission, and no action shares a wide list', () => {
  const source = readFileSync(new URL('../api/community.js', import.meta.url), 'utf8')
  const actions = new Set([...source.matchAll(/action === '(admin_[a-z_]+)'/g)].map(match => match[1]))
  assert.ok(actions.size >= 15, 'the scan found the admin actions')
  assert.deepEqual([...actions].filter(action => !(action in STAFF_PERM)), [], 'admin actions with no permission named')
  assert.deepEqual(Object.keys(STAFF_PERM).filter(action => !actions.has(action)), [], 'permissions for actions that no longer exist')
  // A list is "any one of these", so only an action that genuinely accepts either box may carry one.
  assert.deepEqual(Object.entries(STAFF_PERM).filter(([, perm]) => Array.isArray(perm)), [['admin_update_moderation', ['community', 'settings']]])
  assert.deepEqual(Object.entries(STAFF_PERM).filter(([, perm]) => perm === 'tickets').map(([action]) => action), ['admin_edit_support_reply'])
})
