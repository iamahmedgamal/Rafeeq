import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { communityFeedErrorText } from '../src/utils/communityFeedError.js'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('community feed errors name the failure class and never read as an empty feed', () => {
  assert.match(communityFeedErrorText('failed-precondition'), /failed-precondition/)
  assert.match(communityFeedErrorText('permission-denied'), /permission-denied/)
  assert.match(communityFeedErrorText('unavailable'), /الاتصال/)
  assert.match(communityFeedErrorText('x', true), /Try again/)
  assert.match(read('src/components/Community.jsx'), /savedLoading \|\| savedError \|\| savedMore : loading \|\| feedError/)
  assert.match(read('src/components/Community.jsx'), /&& !visiblePosts\.length/)
})

test('products: plain browsing keeps the page size, unconfirmed hidden by default, no alternatives on unconfirmed', () => {
  const s = read('src/components/ProductsDirectory.jsx')
  assert.match(s, /if \(!term && !exact\) return remoteRows/)
  assert.match(s, /\.slice\(0, 25\)/)
  assert.match(s, /showUnconfirmed/)
  assert.match(s, /classification!=='unknown'&&!!alternativesFor\(row\)\.items\.length/)
  assert.doesNotMatch(s, /brandInitials/)
})

test('the barcode result keeps one state line and makes no safe or unsafe claim', () => {
  const s = read('src/components/ProductsDirectory.jsx')
  assert.match(s, /معندناش حكم عليه/)
  assert.match(s, /ده مش معناه إنه مش مقاطعة/)
  assert.doesNotMatch(s, /لقينا المنتج بالباركود/)
})

test('transit starts empty and the assistant button is icon-only', () => {
  const t = read('src/components/Transit.jsx')
  assert.match(t, /const \[fromSt,setFromSt\]=useState\(''\)/)
  assert.match(t, /const \[toSt,setToSt\]=useState\(''\)/)
  assert.doesNotMatch(read('src/components/AiAssistant.jsx'), /tab==='home'&&<span>/)
})

test('khatma has a done mark and an optional, off-by-default reminder', () => {
  const w = read('src/components/Worship.jsx')
  assert.match(w, /rfq_khatmah_done/)
  assert.match(w, /useState\(\(\) => ls\.get\('rfq_khatmah_remind'\) \|\| ''\)/)
  assert.match(w, /cancelLocalNotification\(7001\)/)
})

test('seed fallback pages locally 25 at a time and legacy posts without a room stay visible', async () => {
  const s = read('src/components/ProductsDirectory.jsx')
  assert.match(s, /allVisible\.slice\(0, seedLimit\)/)
  assert.match(s, /setSeedLimit\(n=>n\+25\)/)
  const { filterPostsByRoom } = await import('../src/utils/communityRooms.js')
  const posts = [{ id: 'a', room: 'transit' }, { id: 'b' }, { id: 'c', room: 'family' }]
  assert.deepEqual(filterPostsByRoom(posts, 'all').map(p => p.id), ['a', 'b', 'c'])
  assert.deepEqual(filterPostsByRoom(posts, 'transit').map(p => p.id), ['a'])
  assert.deepEqual(filterPostsByRoom(posts, 'services'), [])
  assert.match(read('src/components/Community.jsx'), /filterPostsByRoom\(/)
})

test('assistant is a visible named floating button with a real tap target and community areas use the three broad domains', () => {
  assert.match(read('src/App.jsx'), /data-testid="assistant-floating-host"/)
  assert.match(read('src/App.jsx'), /tab!==\'emergency\'/, 'the floating assistant stays visible on every screen except emergency')
  const post = read('src/components/Community.jsx')
  assert.match(post, /flex flex-col gap-1\.5 sm:flex-row sm:items-start sm:justify-between/)
  assert.doesNotMatch(post, /truncate text-sm font-extrabold hover:underline/)
  const fab = read('src/components/AiAssistant.jsx')
  // A negative inline margin pushed the handle off-screen in RTL; it must stay inside the viewport with a real tap target.
  assert.doesNotMatch(fab, /marginInlineStart:\s*-/)
  // Ahmed, 9 Dec: the entry is the app-bar mark now, still a real 44x44 tap target.
  assert.match(fab, /export function AskEntry\(\{ onOpen, mark = 28 \}\)/)
  // 9 Dec: the ring is on a 36dp disc inside the 44dp button, and the tap target is still 44x44.
  // Requirement changed the same day, from the validator: a -4dp inline margin on the button put its hit area over
  // the last 4dp of the header title, so pressing the end of «صلاتك ومصحفك» opened the assistant. The 4dp the title
  // needs comes from the header row's gap now (App.jsx, sub-screen row: gap-1), so the button carries no negative
  // margin at all and its hit area starts where its own 44dp box starts.
  assert.match(fab, /className="grid h-11 w-11 shrink-0 place-items-center rounded-full"/)
  assert.doesNotMatch(fab, /-mx-[0-9]/)
  assert.match(read('src/App.jsx'), /flex min-w-0 flex-1 items-center gap-1"/)
  assert.match(fab, /h-9 w-9 place-items-center rounded-full ring-\[1\.5px\] ring-brand\/20/)
  assert.doesNotMatch(fab, /rounded-s-none|opacity-90/)
  const rooms = read('src/utils/communityProfile.js')
  for (const label of ['ورقك ومصالحك', 'مواصلاتك', 'بيتك وأسرتك']) assert.ok(rooms.includes(label), label)
  for (const id of ["'services'", "'transit'", "'family'"]) assert.ok(rooms.includes('id: ' + id), id)
})
