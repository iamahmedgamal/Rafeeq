import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { allPagesUnread, funnelReadState } from '../src/admin/radarReadState.js'

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const desk = read('src/AdminDesk.jsx')
const promos = read('src/AdminPromos.jsx')
const radar = read('src/AdminRadar.jsx')
const brandData = read('src/admin/AdminBrandData.jsx')
const coverage = read('src/admin/AdminCoverage.jsx')
const admin = read('src/Admin.jsx')
const release = read('.github/workflows/native-android-release.yml')

// Six items from the 23 Dec audit. Each test fails on the code as it stood before the fix, so the defect cannot
// come back quietly.

test('a support reply carries an id, so its notification key is never reply-undefined', () => {
  // The key is built from the review: `reply-${approved.id}`. The review had no id at all, so every reply to every
  // customer sent the same key «reply-undefined» and the second one was treated as a duplicate and dropped.
  assert.match(desk, /reply-\$\{approved\.id\}/)
  const proposed = desk.slice(desk.indexOf('const proposeReply='), desk.indexOf('const send='))
  assert.match(proposed, /setReplyReview\(\{id:/)
  assert.doesNotMatch(desk, /setReplyReview\(\{ticketId:/)
})

test('a refused price form says why on the form, not only inside a modal that is not open yet', () => {
  assert.match(promos, /\{pricingError&&!pricingReview&&<p role="alert"/)
  // The refusal sits above the submit button, which is the control that was refused.
  assert.ok(promos.indexOf('{pricingError&&!pricingReview&&<p role="alert"') < promos.indexOf("type=\"submit\""))
})

test('the reason prompt covers a refund and an activation, not only a rejection', () => {
  assert.doesNotMatch(promos, /at\('اكتب سبب الرفض\.'\)/)
  assert.match(promos, /at\('اكتب سبب التعديل \(3 حروف على الأقل\)\.'\)/)
})

test('a read where every radar list failed is an error, not a ready screen', () => {
  assert.equal(allPagesUnread([false, false, false]), true)
  assert.equal(allPagesUnread([false, true, false]), false)
  assert.equal(allPagesUnread([true, true, true]), false)
  assert.equal(allPagesUnread([]), false)
  assert.equal(allPagesUnread(undefined), false)
  // The funnel over that state is already 'unread', so the two lines agree instead of contradicting.
  assert.equal(funnelReadState({ readState: 'error', readErrors: ['a', 'b', 'c'], listCount: 3 }), 'loading')
  assert.equal(funnelReadState({ readState: 'ready', readErrors: ['a', 'b', 'c'], listCount: 3 }), 'unread')
})

test('the radar read reports each list outcome and loadAll uses it', () => {
  assert.match(radar, /import \{allPagesUnread,funnelReadState,pageReadState\} from '\.\/admin\/radarReadState'/)
  assert.match(radar, /setReadState\(allPagesUnread\(results\)\?'error':'ready'\)/)
  const loadPage = radar.slice(radar.indexOf('const loadPage='), radar.indexOf('const loadAll='))
  assert.match(loadPage, /return true/)
  assert.match(loadPage, /return false/)
})

test('approving a whole topic honours the same permission as the single-row button', () => {
  const click = radar.indexOf('onClick={()=>setTopicReview(group)}')
  const open = radar.lastIndexOf('<button', click)
  const opening = radar.slice(open, radar.indexOf('>', click))
  assert.match(opening, /disabled=\{[^}]*canPublishTips/)
  // One disabled attribute, not two: a duplicate prop is a compile error and the second one silently wins.
  assert.equal((opening.match(/disabled=/g) || []).length, 1)
})

test('the brand data label names every field the row reads', () => {
  const label = brandData.match(/الملفات والمصدر، بينهم · \(([^)]*)\)/)[1]
  const named = label.split('·').map(part => part.trim()).filter(Boolean)
  const destructure = brandData.match(/const \[([^\]]*)\] = draft\.split\('·'\)/)
  assert.ok(destructure, 'the draft is split into the row fields in one place')
  const fields = destructure[1].split(',').map(part => part.trim()).filter(Boolean)
  assert.equal(named.length, fields.length, `label names ${named.length}, row reads ${fields.length}`)
  assert.deepEqual(named.length, 4)
})

test('the coverage sheet does not call a screen new while it is wired and live', () => {
  const row = coverage.slice(coverage.indexOf("area: 'مرجع علامات المقاطعة'"))
  const line = row.slice(0, row.indexOf('},') + 1)
  assert.match(line, /live: true/)
  // The screen it names really is reachable: imported and mounted on a tab that the settings permission opens.
  assert.match(admin, /AdminBrandReference/)
  assert.match(admin, /tab === 'brands'|'brands'/)
})

test('the release workflow names and guards the APK by the number inside the APK', () => {
  // The tree we build from (Rafeeq-native 33187473) writes `versionCode = playVersionCode` in both flavours, so
  // re-deriving the number out of gradle named the website build with nothing and the Play build one ahead of the
  // file it named. aapt reads what is really in the APK, and the name, the guard and the receipt all take it.
  assert.doesNotMatch(release, /build=\$\(sed -n "s\/\.\*playVersionCode/)
  assert.doesNotMatch(release, /build=\$\(\(build \+ 1\)\)/)
  assert.match(release, /builtBadging=\$\(\"\$tools\/aapt\" dump badging \"\$built\"\)/)
  assert.match(release, /build=\$\(echo "\$builtBadging"/)
  assert.match(release, /if \[ "\$build" -le "\$published" \]/)
  // The name is composed from that number, and the signed file has to still carry it.
  assert.ok(release.indexOf('build=$(echo "$builtBadging"') < release.indexOf('out="$RUNNER_TEMP/rafeeq-native-'))
  assert.match(release, /test "\$code" = "\$build"/)
})

test('the release workflow tests the channel it is building', () => {
  assert.match(release, /play\) task=:app:testPlayDebugUnitTest ;;/)
  assert.match(release, /\*\) task=:app:testWebsiteDebugUnitTest ;;/)
  assert.match(release, /gradle "\$task" --stacktrace/)
  // A count over no result files used to print tests=0 as if the suite had run.
  assert.match(release, /if not files:/)
})
