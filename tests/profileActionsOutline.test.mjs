import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 9 Dec: on «حسابي» the loudest thing on the screen was the notification-permission button («اسمح»), while
// the account card and the Google button are the point of the screen. The permission ask becomes an outline
// action, and the Google button keeps its hairline ring without the raised shadow.
test('the profile screen has one filled action, and the Google button is flat', () => {
  const health = readFileSync('src/components/NotificationHealth.jsx', 'utf8')
  const allow = health.split('\n').find(l => l.includes('data-testid="notif-allow"')) || ''
  assert.ok(allow, 'the allow button disappeared')
  assert.ok(!/bg-brand/.test(allow), 'the permission button is still the filled one')
  assert.match(allow, /border border-line bg-transparent/, 'the permission button is not an outline action')
  const row = health.split('\n').find(l => l.includes('onAction={onAction}')) || health.split('\n').find(l => l.includes('{action}</button>')) || ''
  assert.ok(!/bg-nile|bg-brand/.test(row), 'the row action is still filled')
  const google = readFileSync('src/components/GoogleSignInButton.jsx', 'utf8')
  assert.ok(!/shadow-sm/.test(google), 'the Google button is still raised with a shadow')
  assert.match(google, /border border-line/, 'the Google button lost its ring')
})
