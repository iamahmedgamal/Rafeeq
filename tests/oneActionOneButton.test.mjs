import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: one empty state, one button for one action; one «رفيق برو · حتى …» on a screen; and a source
// name always carries the domain a reader can check.
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('goals and the community empty state do not repeat the form button', () => {
  const goals = read('src/components/Goals.jsx')
  assert.ok(!goals.includes('اكتب أول هدف'), 'goals still has a second add button')
  assert.ok(!goals.includes('لسه ما حددتش أهداف'), 'goals still has a second empty message')
  const community = read('src/components/Community.jsx')
  assert.ok(!community.includes('اكتب أول مشاركة'), 'community still has a second compose button')
  assert.match(community, /\{tagFilter!=='all'&&<button/, 'the «show all» button must stay for a filtered empty view')
})

test('the plan and its date are named once, and a trial still says so', () => {
  const app = read('src/App.jsx')
  assert.ok(!app.includes('`رفيق برو · حتى ${proUntil}`'), 'the account screen still repeats the subscription card line')
  assert.match(app, /homeProfileText\(lang, "تجربة حتى \{proUntil\}", \{proUntil: \(proUntil\)\}\)/)
})

test('every source link carries its domain', () => {
  const app = read('src/App.jsx')
  assert.match(app, /\{homeProfileText\(lang, "جنيه، أسعار العملات ·"\)\} <bdi dir="ltr">\{siteLabel\('https:\/\/geneh\.app\/en\/rates'\)\}/)
  assert.match(app, /\{homeProfileText\(lang, "دليلك، بيانات الأسعار ·"\)\} <bdi dir="ltr">\{siteLabel\('https:\/\/getdaleelak\.com\/ar\/api'\)\}/)
  const abroad = read('src/components/Abroad.jsx')
  assert.match(abroad, /sourceHost\(rates\.sourceUrl\)/)
})
