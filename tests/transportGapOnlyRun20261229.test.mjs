// A gap-only run: the missing origins, nothing else, on its own clock, with the breaker on.
//
// 29 Dec 2026: a core repair over 57 Go Bus origins ran 150 minutes, the step was killed mid-write, and the gate found
// the day's own chunks half-written. main: «ضيف read=gap فى الوركفلو وشغّله مرة واحدة للـ٥٠ الباقيين ... الـ٧٥ دقيقة
// تفضل شغالة ... والـbreaker يفضل شغال».
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const workflow = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')

test('read=gap is a choice, and it skips the core and the full bus read', () => {
  assert.match(workflow, /options: \['core', 'tail', 'trains', 'gap'\]/)
  const core = workflow.slice(workflow.indexOf("- name: The day's core"), workflow.indexOf("- name: Read the buses for tomorrow"))
  assert.match(core, /\(inputs\.read \|\| 'core'\) != 'gap'/, 'a gap pass does not compute the core')
  const buses = workflow.slice(workflow.indexOf('- name: Read the buses for tomorrow'), workflow.indexOf('- name: Read the origins the day is missing'))
  assert.match(buses, /\(inputs\.read \|\| 'core'\) != 'gap'/, 'and does not spend 57 origins to repair 50')
})

test('the gap step runs for gap, asks sixty origins, and keeps the breaker on', () => {
  const gap = workflow.slice(workflow.indexOf('- name: Read the origins the day is missing'))
  assert.match(gap, /GAP_MAX_ORIGINS: \$\{\{ \(inputs\.read \|\| 'core'\) == 'gap' && '60' \|\| '20' \}\}/)
  assert.match(gap, /GOBUS_BREAKER: \$\{\{ \(inputs\.read \|\| 'core'\) == 'gap' && 'on' \|\| 'off' \}\}/)
  assert.doesNotMatch(gap, /GOBUS_BREAKER=off node scripts/, 'the breaker is not forced off any more')
})
