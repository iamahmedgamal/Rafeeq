import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { proComparisonRows, proDataNote } from '../src/utils/proCopy.js'

// Ahmed's third annex, items 40 to 43: the comparison table spoke English in an Arabic screen, spelled the two
// columns differently, and promised a daily assistant limit it never printed. No number is printed unless the app
// can keep it true, and this one lives in the app settings, so the table says so instead.
const card = readFileSync(new URL('../src/components/SubscriptionCard.jsx', import.meta.url), 'utf8')
const social = readFileSync(new URL('../src/components/SocialLinks.jsx', import.meta.url), 'utf8')
const policy = { freeChildren: 1, proMembers: 12, freeDocuments: 1, proDocuments: 40, freeReminders: 2, proReminders: 30, reminderGraceDays: 7 }

test('the two column heads are Arabic', () => {
  assert.ok(!card.includes('<th className="p-2 text-start">Free</th>'), 'the free column head is still English')
  assert.match(card, /\{lang==='en'\?'Free':'المجاني'\}/)
  assert.match(card, /\{lang==='en'\?'Pro':'برو'\}/)
})

test('the limits read the same way in both columns', () => {
  const rows = proComparisonRows(policy, 'ar')
  const byId = Object.fromEntries(rows.map(r => [r.id, r]))
  assert.equal(byId.documents.free, '1'); assert.equal(byId.documents.pro, '40')
  assert.equal(byId.meds.free, '2'); assert.equal(byId.meds.pro, '30')
  assert.equal(byId.members.free, '1'); assert.equal(byId.members.pro, '12')
  for (const row of rows) assert.ok(!row.pro.includes('لحد'), 'a Pro cell still says «لحد»: ' + row.pro)
})

test('the assistant row carries no number and points at the settings', () => {
  const ai = proComparisonRows(policy, 'ar').find(r => r.id === 'ai')
  assert.ok(!/\d/.test(ai.free + ai.pro), 'the assistant row prints a number it cannot keep true')
  assert.match(proDataNote(policy, 'ar'), /إعدادات التطبيق/)
  assert.match(proDataNote(policy, 'en'), /app settings/)
})

test('the X card draws one mark, not the mark and the letter', () => {
  assert.ok(!social.includes('<span className="text-xs font-semibold">{name}</span></a>'), 'every card still prints its name under the icon')
  assert.match(social, /\{!\/\^x\$|\^twitter\$\/i\.test\(name\)&&<span className="text-xs font-semibold">\{name\}<\/span>\}/)
})
