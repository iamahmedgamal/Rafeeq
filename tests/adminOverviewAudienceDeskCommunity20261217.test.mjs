// Second manager/designer pass over Overview + Audience + Desk + Community (17 Dec 2026):
// disabled buttons say why, unread counts say «لسه» not 0, a failed lists read is not swallowed,
// already-deleted posts get no second delete, touch targets reach 44px on mobile, and toggle
// chips expose their pressed state instead of colour alone.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { adminText } from '../src/admin/adminI18n.js'

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const overview = read('src/admin/AdminOverview.jsx')
const audience = read('src/AdminAudience.jsx')
const desk = read('src/AdminDesk.jsx')
const community = read('src/AdminCommunity.jsx')

test('audience: inputs and small buttons reach the mobile touch height', () => {
  assert.ok(audience.includes("const inp='min-h-11 sm:min-h-9"))
  assert.ok(audience.includes('inline-flex min-h-11 items-center underline sm:min-h-9'))
  assert.equal(audience.split('min-h-11 rounded-xl border border-line p-2 text-xs sm:min-h-9').length - 1, 2, 'both load-more buttons')
  assert.ok(audience.includes("'min-h-11 rounded-xl border px-3 py-2 text-xs font-bold sm:min-h-9 '"), 'channel kind buttons')
})

test('audience: toggle chips and the user row expose state, selects and search are labelled', () => {
  for (const s of ['aria-pressed={authFlt===k}', 'aria-pressed={mode===k}', 'aria-pressed={active}', 'aria-expanded={open===u.id}'])
    assert.ok(audience.includes(s), s)
  assert.ok(audience.includes('aria-label={opts[0]?.[1]}'), 'filter/category selects carry a label')
  assert.ok(audience.includes("aria-label={at('ابحث بالاسم أو البريد أو الجهاز...')}"))
})

test('audience and desk: a disabled send/lookup/save says why in visible text', () => {
  assert.ok(audience.includes("{!sending&&!m.body.trim()&&<p"))
  assert.ok(desk.includes("{!busy&&!editing&&!draft.trim()&&<p"))
  assert.ok(desk.includes("{!busy&&!lookupId.trim()&&<p"))
  assert.ok(desk.includes("at('مفيش تعديل لسه محتاج حفظ.')"), 'unchanged edit save explains itself')
  assert.ok(desk.includes("const inp='min-h-11 sm:min-h-9"))
  assert.ok(desk.includes('inline-flex min-h-11 items-center self-end px-2'), 'edit-reply is tappable')
})

test('community: unread member count is «لسه», never a printed 0', () => {
  assert.ok(community.includes("loadedAt.users?at('ملفات الأعضاء المحمّلة: {count}',{count:profiles.length}):at('لسه ما اتقرأتش')"))
  assert.ok(!community.includes("<p>{at('ملفات الأعضاء المحمّلة: {count}',{count:profiles.length})}</p>"))
})

test('community: a failed moderation-lists read is named with a retry, not swallowed', () => {
  assert.ok(community.includes("catch{setListsReadError(at('القراءة فشلت'))}"))
  assert.ok(community.includes('{!listsBaseline&&listsReadError&&<p role="alert"'))
  assert.ok(community.includes('onClick={()=>readLists(true)}'))
})

test('community: no second delete on an already-deleted post, stored counters never invent 0', () => {
  assert.ok(community.includes("{!['deleted','deleted_by_user'].includes(p.status)&&!p.deletedByUser&&<button disabled={contentSaving} onClick={() => planContent(p,'deleted')}"))
  assert.ok(community.includes("posts:cur.postsCount??at('غير مسجلة')"))
  assert.ok(!community.includes('likes:cur.likesReceived??0'))
})

test('community: DM send cannot be a silent dead click, toggles expose pressed state', () => {
  assert.ok(community.includes('disabled={dmSaving||!dmTarget.body?.trim()}'))
  assert.ok(community.includes("{!dmSaving&&!dmTarget.body?.trim()&&<p"))
  for (const s of ['aria-pressed={sub===k}', 'aria-pressed={postFilter===fk}', 'aria-pressed={has}', 'aria-pressed={editUser.avatarId===a.id}'])
    assert.ok(community.includes(s), s)
})

test('overview: release links do not take the dashboard away, dead fallback percent is gone', () => {
  assert.equal(overview.split('target="_blank" rel="noreferrer"').length - 1, 2)
  assert.ok(!overview.includes('aiFallbackPct'))
})

test('every reused Arabic string already has an English dashboard entry', () => {
  for (const ar of ['اكتب نص الرسالة.', 'اكتب هوية تذكرة واحدة بدون شرطة مائلة.', 'مفيش تعديل لسه محتاج حفظ.',
    'القراءة فشلت', 'إعادة المحاولة', 'لسه ما اتقرأتش', 'غير مسجلة'])
    assert.notEqual(adminText('en', ar), ar, ar)
})
