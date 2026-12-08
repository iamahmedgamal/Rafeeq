import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// A recitation moves from one ayah to the next inside one listening session. Taking audio focus again for every
// track released it first, so another app could resume for a moment and be paused again, and if that app took focus
// in the gap our request was refused and the recitation ended. This runs the rule that replaced it.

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

test('one listening session takes audio focus once, and a refusal cannot end it', (t) => {
  const tools = jdk()
  if (!tools) { t.skip('no JDK on this machine: the focus rule is a Java class, and it runs where one exists'); return }
  const out = mkdtempSync(join(tmpdir(), 'rafeeq-focus-'))
  try {
    execFileSync(tools.javac, [
      '-encoding', 'UTF-8',
      '-d', out,
      join(ROOT, 'android-src/eg/rafeeq/app/AudioFocusSession.java'),
      join(ROOT, 'tests/java/AudioFocusSessionCheck.java')
    ], { stdio: 'pipe' })
    const printed = execFileSync(tools.java, ['-cp', out, 'AudioFocusSessionCheck'], { encoding: 'utf8' })
    const got = Object.fromEntries(printed.trim().split('\n').map(line => {
      const at = line.indexOf('=')
      return [line.slice(0, at), line.slice(at + 1)]
    }))
    // Nothing is held yet, so the first track asks for focus.
    assert.equal(got.firstTrack, 'REQUEST')
    assert.equal(got.holdsAfterGrant, 'true')
    // Every ayah after that keeps the focus: nothing is dropped and nothing is asked for again.
    assert.equal(got.nextAyah, 'KEEP')
    assert.equal(got.thirdAyah, 'KEEP')
    // Releasing the focus ends the session, so the next track asks again instead of assuming it still holds it.
    assert.equal(got.holdsAfterRelease, 'false')
    assert.equal(got.afterRelease, 'REQUEST')
    // A play request from the page is not a special case: while the focus is held it is kept, so switching what is
    // playing cannot open a window in which another app takes it.
    assert.equal(got.newPlayRequest, 'KEEP')
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
})
