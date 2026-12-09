import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Item 64 (15:50): «هي دي المفروض تكون متفعلة مع النوتيفيكيشنز، يعني مش عارف إيه ده اللي أنا المفروض بفعله
// أوتوماتيك». Exact alarms are what make the adhan land on the minute, and Android grants them only from
// its own settings screen - no app can switch them on. So "on by default with the notifications" can only
// mean: asked in the same breath as the notification permission, on the first-run screen, instead of
// waiting in the profile to be discovered.
const first=readFileSync(new URL('../src/components/FirstRunPermissions.jsx',import.meta.url),'utf8')
const health=readFileSync(new URL('../src/components/NotificationHealth.jsx',import.meta.url),'utf8')

test('the first-run screen asks for exact alarms in the notification step',()=>{
  assert.match(first,/import \{[^}]*openExactAlarmSettings[^}]*\} from '\.\.\/utils\/nativeSystem'/)
  const ask=first.slice(first.indexOf('const askNotifications'),first.indexOf('const askNotifications')+1400)
  assert.match(ask,/setNotif\('granted'\)/,'the grant is recorded first')
  assert.match(ask,/if \(native && sdk >= 31 && exact === 'off'\) await askExactAlarms\(\)/,'the ask follows the grant, on the phones that need it')
  assert.ok(ask.indexOf("setNotif('granted')")<ask.indexOf('await askExactAlarms()'),'nothing is asked before the notification grant is recorded')
})

test('it is a visible row too, so backing out of the system screen is not a dead end',()=>{
  assert.match(first,/<Row icon=\{AlarmClock\} title=\{en \? 'Alarms and reminders' : 'المنبهات والتذكيرات'\}/)
  // 9 Dec: when the notifications are refused, this same row goes to the notification settings instead
  // of offering an ask Android will not show again. Both branches are the row's action, so the dead end
  // this test guards stays closed either way.
  assert.match(first,/onAction=\{notifBlocked \? openNotificationSettings : askExactAlarms\}/)
})

test('granting notifications from the profile asks in the same breath',()=>{
  const allow=health.slice(health.indexOf('const allow = async'),health.indexOf('const v = verdict'))
  // 9 Dec: the card reads one verdict now (grant + the app's own notification switch + the rest of the
  // chain in one snapshot), so the condition names the verdict instead of the raw device info.
  assert.match(allow,/if \(r\.ok && native && verdict\?\.hasDeviceInfo && !verdict\?\.exactAlarms\) \{ await openExactAlarmSettings\(\)/)
})

test('the permission itself is never gated on the exact-alarm answer',()=>{
  const ask=first.slice(first.indexOf('const askNotifications'),first.indexOf('const askNotifications')+1400)
  assert.ok(!/return\s*\{?\s*ok:\s*false/.test(ask),'a refused exact-alarm screen does not fail the notification grant')
})
