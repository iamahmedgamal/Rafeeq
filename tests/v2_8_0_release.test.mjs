// Android push delivery, launch permissions and release publishing guards.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { fcmMessage, isDeadTokenResponse, PUSH_CHANNEL_ID } from '../server/_firebaseAdmin.js'
import { PLACES_BY_SERVICE as PLACES } from '../src/data/places.js'

const read = p => fs.readFileSync(p, 'utf8')

test('server pushes use one FCM shape: high priority, the app channel, string data', () => {
  const m = fcmMessage('tok', 'عنوان', 'نص', { postId: 12, empty: null }).message
  assert.equal(m.token, 'tok')
  assert.equal(m.android.priority, 'HIGH')
  assert.equal(m.android.notification.channel_id, PUSH_CHANNEL_ID)
  assert.deepEqual(m.data, { postId: '12', empty: '' })
  assert.equal(fcmMessage('t', 'x', 'y').message.data, undefined)
  assert.ok(read('src/firebase.js').includes(`id:'${PUSH_CHANNEL_ID}'`), 'the app creates the channel the server targets')
  for (const f of ['api/notify.js', 'api/community.js']) assert.ok(read(f).includes('fcmMessage(') && read(f).includes('isDeadTokenResponse'), f)
})

test('dead device tokens are recognised', async () => {
  assert.equal(await isDeadTokenResponse(new Response('{}', { status: 200 })), false)
  assert.equal(await isDeadTokenResponse(new Response('{}', { status: 404 })), true)
  assert.equal(await isDeadTokenResponse(new Response(JSON.stringify({ error: { details: [{ errorCode: 'UNREGISTERED' }] } }), { status: 400 })), true)
  assert.equal(await isDeadTokenResponse(new Response('{"error":"quota"}', { status: 429 })), false)
})

test('no permission dialogs at launch: home and prayer times use GPS only when already allowed', () => {
  assert.ok(read('src/utils/location.js').includes('export async function getCoordsIfAllowed'))
  const home = read('src/components/HomeHub.jsx')
  assert.ok(home.includes('getCoordsIfAllowed()') && !home.includes('getCurrentCoords()'))
  assert.ok(read('src/components/Worship.jsx').includes('getCoordsIfAllowed().then'))
})

test('notification card: one instant notification, and the device is linked for server pushes once allowed', () => {
  const card = read('src/components/NotificationHealth.jsx')
  assert.ok(!card.includes('nativeShown'), 'instant test must not post twice')
  assert.ok(card.includes('registerNativePushToken(false)'))
})

test('UI regressions: quick-actions bubble has a real size, no duplicate places', () => {
  const lt = read('src/components/LifeTimeline.jsx')
  assert.ok(!/\bh-13\b|\bw-13\b/.test(lt) && lt.includes('h-[52px] w-[52px]'))
  for (const [kind, list] of Object.entries(PLACES)) {
    const keys = list.map(p => `${Number(p.lat).toFixed(4)},${Number(p.lng).toFixed(4)}`)
    assert.equal(new Set(keys).size, keys.length, `duplicate coordinates in ${kind}`)
  }
})

test('CI: missing release credentials fail the signing job and publishing verifies before creating a release', () => {
  const wf = read('.github/workflows/android-apk.yml')
  const signing = wf.slice(wf.indexOf('- name: Build Signed Release APK'), wf.indexOf('- name: Verify APK against'))
  assert.match(signing, /Release signing requires[^\n]+\n\s+exit 1/)
  assert.match(wf, /verify-release-evidence\.mjs run/); assert.match(wf, /verify-release-evidence\.mjs native/)
  const publisher = read('scripts/publish-android-release.sh')
  assert.ok(publisher.indexOf('verify-apk-signer.sh') < publisher.indexOf('gh release create'))
  assert.match(publisher, /"\$build" -le "\$previous_build"/)
  assert.match(publisher, /if \[\[ "\$draft" != true \]\]; then[\s\S]*?exit 1[\s\S]*?--clobber/)
  assert.ok(wf.includes('contents: write'))
  const eslint = JSON.parse(read('.eslintrc.json'))
  assert.equal(eslint.rules['react/jsx-no-undef'], 'error')
})

test('support replies reach the phone and open the support chat', () => {
  const desk = read('src/AdminDesk.jsx')
  assert.ok(desk.includes("uids:[approved.uid]") && desk.includes("targetTab:'support'") && !desk.includes('tokens:[token]'), 'notify API takes uids, not raw tokens')
  const notify = read('api/notify.js')
  assert.ok(notify.includes('NOTIFY_TABS') && notify.includes('{ targetTab }'))
  const app = read('src/App.jsx')
  assert.ok(app.includes("target==='support'?'suggest':target"), "'support' maps to the real support tab")
})
