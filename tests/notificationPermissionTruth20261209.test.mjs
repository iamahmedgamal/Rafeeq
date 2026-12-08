import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { judgeNotificationPermission, notificationSummary, shouldAskForNotifications } from '../src/utils/permissionTruth.js'

const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8')
const card = read('../src/components/NotificationHealth.jsx')
const first = read('../src/components/FirstRunPermissions.jsx')
const app = read('../src/App.jsx')
const button = read('../src/components/GoogleSignInButton.jsx')

const ALL_GOOD = 'كل حاجة جاهزة'

test('a grant with the app switch off is «مقفولة», not «مفعّلة» — Android delivers nothing', () => {
  const v = judgeNotificationPermission('granted', { notificationsEnabled: false, sdk: 34 })
  assert.equal(v.status, 'blocked')
  assert.equal(v.granted, false)
  assert.equal(v.label, 'مقفولة')
  assert.equal(v.needsSettings, true)
  assert.match(v.note, /إعدادات/)
})

test('a real grant reads as on, and the verdict is the only place that decides', () => {
  const v = judgeNotificationPermission('granted', { notificationsEnabled: true, exactAlarms: true, batteryUnrestricted: true, sdk: 34 })
  assert.equal(v.status, 'granted')
  assert.equal(v.granted, true)
  assert.equal(v.label, 'مفعّلة')
  assert.equal(v.note, '')
})

test('refused, never-asked, unknown and unsupported each keep their own reading', () => {
  assert.equal(judgeNotificationPermission('denied', null).status, 'denied')
  assert.equal(judgeNotificationPermission('denied', null).canAsk, false)
  assert.equal(judgeNotificationPermission('prompt', null).status, 'ask')
  assert.equal(judgeNotificationPermission('prompt', null).canAsk, true)
  assert.equal(judgeNotificationPermission('prompt', null).label, 'مش مفعّلة')
  assert.equal(judgeNotificationPermission('unsupported', null).label, 'غير مدعومة')
  assert.equal(judgeNotificationPermission('unknown', null).label, 'بنتأكد…')
})

test('the summary may never say «كل حاجة جاهزة» unless the chip says it is on', () => {
  const states = ['granted', 'denied', 'prompt', 'unknown', 'unsupported']
  const infos = [null,
    { notificationsEnabled: true, exactAlarms: true, batteryUnrestricted: true, blockedChannels: [], sdk: 34 },
    { notificationsEnabled: false, exactAlarms: true, batteryUnrestricted: true, blockedChannels: [], sdk: 34 },
    { notificationsEnabled: true, exactAlarms: false, batteryUnrestricted: false, blockedChannels: ['a'], sdk: 34 }]
  for (const state of states) {
    for (const info of infos) {
      const v = judgeNotificationPermission(state, info)
      const summary = notificationSummary(v, { blockedChannels: v.blockedChannels })
      if (summary.includes(ALL_GOOD)) {
        assert.equal(v.label, 'مفعّلة', `${state} + ${JSON.stringify(info)} said all good while the chip read ${v.label}`)
      }
    }
  }
})

test('the all-good line needs the whole chain, not just the grant', () => {
  const on = judgeNotificationPermission('granted', { notificationsEnabled: true, exactAlarms: true, batteryUnrestricted: true, sdk: 34 })
  assert.match(notificationSummary(on, {}), new RegExp(ALL_GOOD))
  const exactOff = judgeNotificationPermission('granted', { notificationsEnabled: true, exactAlarms: false, batteryUnrestricted: true, sdk: 34 })
  assert.doesNotMatch(notificationSummary(exactOff, { fixNote: 'صلّح البنود اللي تحت.' }), new RegExp(ALL_GOOD))
  const batteryOff = judgeNotificationPermission('granted', { notificationsEnabled: true, exactAlarms: true, batteryUnrestricted: false, sdk: 34 })
  assert.doesNotMatch(notificationSummary(batteryOff, { fixNote: 'صلّح البنود اللي تحت.' }), new RegExp(ALL_GOOD))
  const channelBlocked = judgeNotificationPermission('granted', { notificationsEnabled: true, exactAlarms: true, batteryUnrestricted: true, blockedChannels: ['x'], sdk: 34 })
  assert.doesNotMatch(notificationSummary(channelBlocked, { fixNote: 'صلّح البنود اللي تحت.' }), new RegExp(ALL_GOOD))
})

test('the ask rule stops the moment it is granted, refused or snoozed', () => {
  const ask = judgeNotificationPermission('prompt', null)
  const on = judgeNotificationPermission('granted', null)
  const refused = judgeNotificationPermission('denied', null)
  assert.equal(shouldAskForNotifications({ verdict: ask }), true)
  assert.equal(shouldAskForNotifications({ verdict: on }), false)
  assert.equal(shouldAskForNotifications({ verdict: ask, dismissed: true }), false)
  assert.equal(shouldAskForNotifications({ verdict: ask, shown: true }), false)
  assert.equal(shouldAskForNotifications({ verdict: ask, snoozeUntil: Date.now() + 60000 }), false)
  assert.equal(shouldAskForNotifications({ verdict: ask, snoozeUntil: Date.now() - 1000 }), true)
  assert.equal(shouldAskForNotifications({ verdict: refused }), true)
})

test('the account card reads one verdict for the chip, the summary and every row', () => {
  assert.ok(card.includes("import { announceNotificationPermission, notificationSummary, onNotificationPermission, readNotificationPermission } from '../utils/permissionTruth'"))
  assert.ok(card.includes('const summary = v ? notificationSummary(v,'))
  assert.ok(card.includes('{label}'))
  assert.ok(!card.includes("const granted = state === 'granted'"), 'the card must not judge the state on its own')
  assert.ok(!card.includes('getNotificationPermissionState'), 'no second reading of the permission')
  // a grant made in this card is announced, so the home banner closes too
  assert.ok(card.includes('if (r.ok) announceNotificationPermission()'))
})

test('the first-run sheet ticks only what the device reports, and announces the grant', () => {
  assert.ok(first.includes("import { announceNotificationPermission, readNotificationPermission } from '../utils/permissionTruth'"))
  assert.ok(first.includes('announceNotificationPermission()'))
  assert.ok(first.includes('const v = await readNotificationPermission()'))
  assert.ok(first.includes("if (v?.granted) setNotif('granted')"), 'the tick follows the re-read, not the call result')
  // the grey tiles and buttons are gone: the rows use the brand tokens
  assert.ok(!first.includes('bg-slate-100 text-nile'), 'no slate action buttons')
  assert.ok(first.includes('border border-brand/30 bg-mint-wash'), 'row actions carry the brand tint, not slate grey')
})

test('the home banner follows the same verdict and closes on any grant', () => {
  assert.ok(app.includes('const pushAllowed=!!pushVerdict&&!pushVerdict.granted'))
  assert.ok(app.includes('{pushPrompt&&pushAllowed&&!themeIntro&&tab===\'worship\''), 'the ask lives on the prayers screen, not the first home screen')
  assert.ok(app.includes('const off=onNotificationPermission(read)'))
  assert.ok(app.includes('if(permsIntro)return'), 'closing the sheet re-reads the permission')
  assert.ok(app.includes("readNotificationPermission().then(v=>{if(v?.granted){setPushPrompt(false);ls.set('push_prompt_dismissed','1')}})"), 'a grant found there dismisses the banner')
  assert.ok(app.includes('if(v?.granted){setPushPrompt(false);ls.set(\'push_prompt_dismissed\',\'1\');announceNotificationPermission()'), 'a granted permission closes the banner even when the push token failed')
})

test('the Google button is the Google button, in both places', () => {
  for (const c of ['#EA4335', '#4285F4', '#FBBC05', '#34A853']) assert.ok(button.includes(c), c)
  assert.ok(button.includes('GoogleSignInButton'))
  assert.ok(app.includes("import GoogleSignInButton from './components/GoogleSignInButton'"))
  assert.ok(app.includes('<GoogleSignInButton busy={gBusy}'))
  assert.ok(first.includes("import GoogleSignInButton from './GoogleSignInButton'"))
  assert.ok(first.includes('<GoogleSignInButton busy={busy === \'acct\'}'))
  assert.ok(app.includes('المتابعة بجوجل') && first.includes('المتابعة بجوجل'))
})
