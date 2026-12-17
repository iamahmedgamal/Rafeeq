// First-open flow and the in-screen offer, per Ahmed's voice note of 2026-12-06:
// one permission sheet at first open (GPS + notifications + an account for sync), and when location
// is refused the prayer screen keeps offering «حسب موقعي» instead of dead-ending on a fallback.
import test from 'node:test'
import assert from 'node:assert/strict'
import {tagAround} from './helpers/jsxTag.mjs'
import fs from 'node:fs'

const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8')
const first = read('../src/components/FirstRunPermissions.jsx')
const worship = read('../src/components/Worship.jsx')
const app = read('../src/App.jsx')

test('first open asks for GPS, notifications and an account for sync — all in the one sheet', () => {
  assert.ok(first.includes('signInWithGoogle'))
  assert.ok(first.includes('المتابعة بجوجل'))
  // the note is the profile card's own wording, reused rather than rewritten
  assert.ok(first.includes('لو سجّلت بجوجل هتوصلك ردودنا ورسائلك على أي جهاز'))
  assert.ok(first.includes('الموقع (GPS)') && first.includes('الإشعارات'))
  // one first-open sheet in the whole app: no second permission ask elsewhere
  assert.equal(app.match(/<FirstRunPermissions/g)?.length, 1)
})

test('the account row follows the real session and never ticks an anonymous one', () => {
  assert.ok(first.includes('onAuthStateChanged(auth'))
  assert.ok(first.includes('!u.isAnonymous && u.email'))
  assert.ok(first.includes("acct === 'signed' ? (en ? 'Your account' : 'حسابك')"))
})

test('the account row is never buttonless while auth settles', () => {
  // seeded from the session that already exists, not from a 'checking' state that hides the button
  assert.ok(first.includes("useState(() => (auth.currentUser && !auth.currentUser.isAnonymous && auth.currentUser.email) ? 'signed' : 'guest')"))
  assert.ok(!first.includes("const [acct, setAcct] = useState('checking')"))
})

test('a failed or refused sign-in leaves the row un-ticked and says why', () => {
  const fn = first.slice(first.indexOf('const askAccount'), first.indexOf('const askNotifications'))
  assert.ok(fn.length > 0)
  assert.ok(fn.includes('googleErrorText(e)'))
  // only the auth listener may tick the row; the tap handler never claims success on its own
  assert.ok(!fn.includes("setAcct('signed')"))
  assert.ok(first.includes('role="alert"'))
})

test('a manual pick offers «حسب موقعي» instead of dead-ending on the fallback', () => {
  assert.ok(worship.includes('data-testid="prayer-switch-to-gps"'))
  assert.ok(worship.includes("city!==''&&prayers&&!prayers.locationIsGps&&locPerm!=='granted'&&!gpsPromptOff"))
  assert.ok(worship.includes('تحب تخلّيها حسب موقعك؟'))
})

test('switching clears the manual pick before asking for the permission', () => {
  const fn = worship.slice(worship.indexOf('const switchToGps'), worship.indexOf('const dismissGpsPrompt'))
  assert.ok(fn.length > 0)
  assert.ok(fn.includes("ls.set('rafeeq_prayer_country', '')"))
  assert.ok(fn.includes("ls.set('rafeeq_prayer_city_mode', 'auto')"))
  assert.ok(fn.includes("ls.set('rafeeq_prayer_country_city', '')"))
  assert.ok(fn.includes("setCountry('')") && fn.includes("setCity('')"))
  // the permission path is the same one the denied card uses, not a second implementation
  assert.ok(fn.includes('grantLocation()'))
})

test('a hard denial routes the offer to app settings, and the button says so', () => {
  assert.ok(worship.includes('isNativeApp()&&locPerm===\'denied\'?wt("افتح الإعدادات وفعّل الموقع"):wt("حسب موقعي")'))
})

test('dismissing the offer hides the card only — the option in the select stays', () => {
  assert.ok(worship.includes("ls.get('rafeeq_prayer_gps_prompt_off') === '1'"))
  assert.ok(worship.includes("ls.set('rafeeq_prayer_gps_prompt_off', '1')"))
  const fallbackAt = worship.indexOf('{usingFallbackLocation(')
  assert.ok(fallbackAt > 0, 'the fallback option is gone')
  const option = tagAround(worship, fallbackAt)
  assert.equal(option.name, 'option', 'the fallback label still sits in an option')
  assert.match(option.tag, /value=""/, 'the option still stands for "no choice yet"')
  const optionLine = worship.slice(option.open, worship.indexOf('\n', option.open) > 0 ? worship.indexOf('\n', option.open) : worship.length)
  assert.ok(!optionLine.includes('gpsPromptOff'), 'dismissing the offer must not hide the option')
})

test('prayer times are never gated behind location: the timings block has no permission condition', () => {
  const lines = worship.split('\n')
  const cardAt = lines.findIndex(l => l.includes('data-testid="prayer-switch-to-gps"'))
  const timesAt = lines.findIndex(l => l.includes('{prayerToday?.timings && ('))
  assert.ok(cardAt > 0 && timesAt > cardAt)
  assert.ok(!lines.slice(cardAt + 1, timesAt).some(l => l.includes('locPerm')))
})
