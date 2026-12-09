// A reminder's press must land on what the notice says.
//
// «ساعة استجابة يوم الجمعة» says to send salawat and make du'a, and its press used to open
// «الاستخارة وأدعية الحاجة والفرج»: a category the notice never names. The adhkar screen has no
// salawat set to open instead (ADHKAR_CATS and ADHKAR, checked 09/12/2026), and adding religious
// content is not a fix a reminder may make on its own. So the press opens the worship section itself
// and the notice's words stay untouched.
//
// The reminder file is read as text on purpose: it pulls the notification plugin, which the tests do
// not install, and the thing being checked is the literal a press carries.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ADHKAR_CATS, ADHKAR } from '../src/data/worship.js'

const source = readFileSync(new URL('../src/utils/notificationPrefs.js', import.meta.url), 'utf8')
const categoryName = entry => typeof entry === 'string' ? entry : entry?.cat || entry?.name || ''

test('every adhkar target a reminder opens is a category the adhkar screen has', () => {
  const known = new Set(ADHKAR_CATS.map(categoryName))
  const targets = [...source.matchAll(/worshipIntent:\{sub:'adhkar',cat:'([^']+)'\}/g)].map(match => match[1])
  assert.ok(targets.length > 0, 'the adhkar reminders still carry a target to check')
  for (const cat of targets) {
    assert.ok(known.has(cat), `a reminder opens «${cat}», which is not an adhkar category`)
    assert.ok(ADHKAR.some(item => item.cat === cat), `a reminder opens «${cat}», which has no adhkar in it`)
  }
})

test('the Friday salawat reminder opens the worship section, not a category it never names', () => {
  const line = source.split('\n').find(row => row.includes("id:'friday_salawat'"))
  assert.ok(line, 'the reminder still exists')
  assert.match(line, /targetTab:'worship'/, 'it still lands in the worship section')
  assert.doesNotMatch(line, /worshipIntent/, 'and it names no category to open')
  assert.match(line, /الصلاة على النبي/, 'the words are unchanged')
  assert.doesNotMatch(line, /الاستخارة/, 'the Istikhara category is gone from it')
})
