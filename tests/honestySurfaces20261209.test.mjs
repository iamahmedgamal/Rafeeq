// Three more places that promised a state nobody measured: a green «محدّث» chip with a default status, a
// green dot that read as «live» for a service whose only claim is that its published text offers an online
// route, and two screens that scheduled reminders silently after the OS refused the permission.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8')
const stateViews = read('../src/components/ui/StateViews.jsx')
const app = read('../src/App.jsx')
const vault = read('../src/components/Vault.jsx')
const dailyCard = read('../src/components/DailyCardHome.jsx')

test('FreshnessBadge cannot claim «محدّث» without a status', () => {
  assert.match(stateViews, /export function FreshnessBadge\(\{ status, label \}\)/)
  assert.doesNotMatch(stateViews, /status = 'fresh'/)
  assert.doesNotMatch(stateViews, /label = 'محدّث'/)
  assert.match(stateViews, /if \(!status\) return null/)
})

test('a freshness tone without a label renders nothing rather than an empty chip', () => {
  assert.match(stateViews, /const text = label \|\|/)
  assert.match(stateViews, /if \(!text\) return null/)
})

test('the service chip states the fact in words, not as a green live dot', () => {
  assert.doesNotMatch(app, /rounded-full bg-emerald align-middle/)
  assert.match(app, /· بتتعمل أونلاين/)
})

test('the vault says when expiry reminders cannot be scheduled', () => {
  assert.match(vault, /import \{ syncBlocked, syncGroup \} from '\.\.\/utils\/reminders'/)
  assert.match(vault, /setRemBlocked\(b==='denied'\|\|b==='prompt'\)/)
  assert.match(vault, /if\(!items\.length\)\{setRemBlocked\(false\);return\}/)
  assert.match(vault, /\{remBlocked&&<p role="status"/)
  assert.match(vault, /الإشعارات مرفوضة، فتذكيرات انتهاء المستندات مش هتوصلك/)
})

test('the daily card stops promising a reminder the OS will not deliver', () => {
  assert.match(dailyCard, /LocalNotifications\.checkPermissions\(\)\.then\(p=>setPermBlocked/)
  assert.match(dailyCard, /const blockedReminder=!!\(openCard&&enabled&&isNative\(\)&&permBlocked\)/)
  assert.match(dailyCard, /\{blockedReminder&&<p role="status"/)
  assert.match(dailyCard, /الإشعارات مرفوضة، فالتذكير ده مش هيوصلك/)
  assert.match(dailyCard, /\{\(needSettings\|\|blockedReminder\)&&<button/)
})
