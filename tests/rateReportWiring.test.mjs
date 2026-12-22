import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('App hands Abroad the existing support screen as the rate fallback', () => {
  const app = read('src/App.jsx')
  assert.match(app, /<Abroad[^>]*onOpenSupport=\{visible\('suggest'\)\?\(\)=>openPortal\('suggest'\):undefined\}/)
})

test('Abroad wires RateReport to the tickets collection with rule-compliant fields', () => {
  const s = read('src/components/Abroad.jsx')
  assert.match(s, /import RateReport from '\.\/RateReport'/)
  assert.match(s, /onRateFallback=\{onOpenSupport\}/)
  assert.match(s, /onSubmitReport=\{submitReport\}/)
  // التعاقد اتغير: نفس الحقول بالظبط، بس الكتابة بقت من ticketWrite.js اللي بيأكد من السيرفر
  // بعد الكتابة، عشان RateReport ما تقولش «تم» على write اتطابور محلياً.
  // The rule's fields, and the id an anonymous writer must carry. The row was pinned as one literal call, which broke
  // the day the anonymous branch was added - a correct change that failed a test about the wrong thing. The question
  // is which fields go out and under which id, so that is what is asked here (22 Dec 2026).
  assert.match(s, /const row = \{ \.\.\.payload, uid: u\.uid, status: 'open', lastBy: 'user', updatedAt: serverTimestamp\(\), ts: serverTimestamp\(\) \}/)
  assert.match(s, /if \(u\.isAnonymous\) await writeTicket\(\{ db, payload: row, anonUid: u\.uid \+ '_' \+ Math\.floor\(Date\.now\(\) \/ 864e5\) \}\)/)
  assert.match(s, /else await writeTicket\(\{ db, payload: row \}\)/)
  // Re-pinned 2026-12-20. The report used to be handed the web build constant. On 19 Dec 2026 it was changed to the
  // version the device actually reports, because the web constant names a build the installed app never ran. The
  // promise this line protects is that a report names the build it came from, so it pins that source instead.
  assert.match(s, /appVersion=\{reportBuild\}/)
  assert.match(s, /ticketAppVersion\(\)/)
})

test('the exact ticket keys the report writes are all allowed by the create rule', () => {
  const rules = read('firestore.rules')
  const block = rules.slice(rules.indexOf('match /tickets/{id}'))
  const m = /allow create:[\s\S]*?keys\(\)\.hasOnly\(\[([^\]]+)\]\)/.exec(block)
  assert.ok(m, 'tickets create rule not found')
  const allowed = new Set(m[1].split(',').map(x => x.trim().replace(/^'|'$/g, '')))
  const written = ['text', 'kind', 'appVersion', 'uid', 'status', 'lastBy', 'updatedAt', 'ts']
  for (const k of written) assert.ok(allowed.has(k), `rule rejects "${k}"`)
  assert.match(block, /request\.resource\.data\.status == 'open'/)
  assert.match(block, /request\.resource\.data\.lastBy == 'user'/)
})
