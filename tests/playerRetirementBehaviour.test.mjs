import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// A hand-over replaces the playing MediaPlayer with the next one, and the outgoing player is released a moment
// later. That release used to be a bare postDelayed, and a pause or a stop inside those 600 ms cleared every
// Handler callback, so the player was never released at all. This runs the rule that replaced it: whichever comes
// first, the timer or a teardown, the player is released exactly once.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

function jdk() {
  const candidates = [
    process.env.JAVAC,
    process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin', 'javac') : null,
    'javac'
  ].filter(Boolean)
  for (const javac of candidates) {
    try {
      execFileSync(javac, ['-version'], { stdio: 'ignore' })
      const java = javac.includes('/') ? join(dirname(javac), 'java') : 'java'
      if (javac.includes('/') && !existsSync(java)) continue
      return { javac, java }
    } catch {}
  }
  return null
}

test('a replaced player is released exactly once, by the timer or by the teardown', (t) => {
  const tools = jdk()
  if (!tools) { t.skip('no JDK on this machine: the retirement rule is a Java class, and it runs where one exists'); return }
  const out = mkdtempSync(join(tmpdir(), 'rafeeq-retire-'))
  try {
    execFileSync(tools.javac, [
      '-encoding', 'UTF-8',
      '-d', out,
      join(ROOT, 'android-src/eg/rafeeq/app/PlayerRetirement.java'),
      join(ROOT, 'tests/java/PlayerRetirementCheck.java')
    ], { stdio: 'pipe' })
    const printed = execFileSync(tools.java, ['-cp', out, 'PlayerRetirementCheck'], { encoding: 'utf8' })
    const got = Object.fromEntries(printed.trim().split('\n').map(line => {
      const at = line.indexOf('=')
      return [line.slice(0, at), line.slice(at + 1)]
    }))
    // Nothing is released inside the hand-over itself, and the player waits for its delay.
    assert.equal(got.afterRetire, ';waiting=1')
    // The timer releases it, once.
    assert.equal(got.afterTimer, 'a;waiting=0')
    assert.equal(got.afterTimerAgain, 'a;waiting=0')
    // A teardown inside the window releases it instead, so clearing the Handler callbacks cannot lose it.
    assert.equal(got.afterTeardown, 'a,b;waiting=0')
    // The timer firing afterwards releases nothing a second time.
    assert.equal(got.afterLateTimer, 'a,b;waiting=0')
    // Two hand-overs inside one window both end up released.
    assert.equal(got.afterTwoPending, 'a,b,c,d;waiting=0')
    // A hand-over with nothing to release schedules nothing and releases nothing.
    assert.equal(got.afterNull, 'a,b,c,d;waiting=0')
    assert.equal(got.nullScheduled, '0')
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
})
