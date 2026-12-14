import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { jdk } from './helpers/jdk.mjs'

// The alarms behind the prayer alerts. What is worth running rather than reading is the arithmetic: which instants
// are armed, what each one is called, when the top-up comes round, and how late an alarm may still count as its own
// prayer. A wrong answer here is a prayer that does not arrive.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

test('the plan arms the next fortnight, one stable id per instant, and tops itself up after midnight', (t) => {
  const tools = jdk()
  if (!tools) { t.skip('no JDK on this machine: the scheduler arithmetic is a Java class, and it runs where one exists'); return }
  const out = mkdtempSync(join(tmpdir(), 'rafeeq-adhan-'))
  try {
    execFileSync(tools.javac, [
      '-encoding', 'UTF-8',
      '-d', out,
      join(ROOT, 'android-src/eg/rafeeq/app/AdhanSchedule.java'),
      join(ROOT, 'tests/java/AdhanScheduleCheck.java')
    ], { stdio: 'pipe' })
    const printed = execFileSync(tools.java, ['-cp', out, 'AdhanScheduleCheck'], { encoding: 'utf8' })
    const got = Object.fromEntries(printed.trim().split(/\r?\n/).map(line => {
      const at = line.indexOf('=')
      return [line.slice(0, at), line.slice(at + 1)]
    }))
    // Two days of five prayers, one of them already past: nine are armed, in order.
    assert.equal(got.armed, '9')
    assert.equal(got.firstIsFirst, 'true')
    assert.equal(got.sorted, 'true')
    // A minute apart is enough to tell two events apart, and the same instant always gets the same id.
    assert.equal(got.sameId, 'true')
    assert.equal(got.idsDiffer, 'true')
    assert.equal(got.idInRange, 'true')
    // The top-up lands just after the next midnight, never in the past.
    assert.equal(got.topUpAfterNow, 'true')
    assert.equal(got.topUpMinutes, '5')
    // An alarm that arrives a few minutes late is still that prayer; one that arrives long after is not.
    assert.equal(got.freshFires, 'true')
    assert.equal(got.staleDropped, 'false')
    // With the exemption the adhan plays; without it the same instant posts the ordinary alert. This is what the
    // permission receiver relies on when Android takes the exemption back.
    assert.equal(got.exactPlaysAdhan, 'true')
    assert.equal(got.exactPlaysAlert, 'false')
    assert.equal(got.deniedPlaysAdhan, 'false')
    assert.equal(got.deniedPostsAdhanAsAlert, 'true')
    assert.equal(got.exactPostsAdhan, 'false')
    assert.equal(got.anyPostsAlert, 'true')
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
})
