import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const sheet = fs.readFileSync(new URL('../src/components/FirstRunPermissions.jsx', import.meta.url), 'utf8')
const home = fs.readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
const loc = fs.readFileSync(new URL('../src/utils/location.js', import.meta.url), 'utf8')

// The app already wrote the right sentence for a refused permission; it threw it away. These tests hold
// the three places that now show it, and the exact-alarm row that used to offer a request Android will
// no longer show.
test('a refused location says why, inside the row the person just tapped', () => {
  assert.ok(sheet.includes('const [locErr, setLocErr] = useState(\'\')'), 'the row needs somewhere to keep the reason')
  assert.ok(sheet.includes('setLocErr(res?.error || \'\')'), 'the reason comes from getCurrentCoords, not a new sentence')
  assert.ok(sheet.includes('onAction={askLocation} error={locErr}'), 'and it is rendered in the location row')
})

test('a refused notification permission says why, inside its row', () => {
  assert.ok(sheet.includes('const [notifErr, setNotifErr] = useState(\'\')'))
  assert.ok(sheet.includes('setNotifErr(r?.msg || \'\')'), 'requestAllNotificationPermissions already returns the sentence')
  assert.ok(sheet.includes('onAction={askNotifications} error={notifErr}'))
})

test('the reason is rendered under the button, as an alert, not as a toast', () => {
  const row = sheet.slice(sheet.indexOf('function Row('), sheet.indexOf('export default function FirstRunPermissions'))
  assert.ok(row.includes('{error && <p role="alert"'), 'the message belongs in the row')
})

test('once notifications are refused, the exact-alarm row stops offering a request that cannot happen', () => {
  assert.ok(sheet.includes('const notifBlocked = notif === \'denied\''))
  assert.ok(sheet.includes('onAction={notifBlocked ? openNotificationSettings : askExactAlarms}'), 'it takes them to the settings that unblock it')
  assert.ok(sheet.includes('error={notifBlocked ? exactBlockedNote : \'\'}'), 'and says why in the row')
  assert.ok(sheet.includes('الإشعارات مرفوضة، فمش هنقدر نظبط منبه دقيق غير لما تسمح بيها.'), 'the note states the result, not the step the button already names')
})

test('the prayer card says why it has no times when location is refused', () => {
  assert.ok(loc.includes('export const LOCATION_DENIED_HINT'), 'one sentence, in one place')
  assert.ok(loc.includes('error: LOCATION_DENIED_HINT'), 'getCurrentCoords uses it too, so both say the same words')
  assert.ok(home.includes('getLocationPermissionState'), 'the card reads the real permission, not a guess')
  // The card's face moved into its own component on 13 Dec, so the line is asserted where it is drawn now - the same
  // two assertions, against the file that renders the card.
  const face = fs.readFileSync(new URL('../src/components/PrayerCardFace.jsx', import.meta.url), 'utf8')
  assert.ok(face.includes('data-testid="home-location-denied"'), 'and renders the line on the card')
  assert.ok(face.includes('deniedHint = LOCATION_DENIED_HINT'), 'the face defaults to that same sentence')
  assert.ok(face.includes('{deniedHint}'), 'and draws it, so the words on the card are the shared constant')
})

test('the prayer card hears the refusal from the screen that caused it, not only at mount', () => {
  assert.ok(loc.includes('export function announceLocationPermission'))
  assert.ok(loc.includes('export function onLocationPermission'))
  assert.ok(sheet.includes('announceLocationPermission()'), 'the setup row announces the refusal')
  assert.ok(home.includes('onLocationPermission(read)'), 'the card re-reads when that announcement lands')
  assert.ok(home.includes("window.addEventListener('focus',onBack)"), 'and again on the way back from settings')
})
