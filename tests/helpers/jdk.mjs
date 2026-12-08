import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'

// The audio behaviour tests compile and run the real Java classes with a plain javac. On a laptop without a JDK
// that skip is honest. On CI it is not: those are the only tests that run the code behind background playback,
// and a green run that skipped them proves nothing about the thing users feel. So a missing JDK fails the test
// there instead of skipping it, and the workflow installs one (actions/setup-java, temurin 17).
export function jdk() {
  const candidates = [
    process.env.JAVAC,
    process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin', 'javac') : null,
    'javac'
  ].filter(Boolean)
  for (const javac of candidates) {
    try {
      execFileSync(javac, ['-version'], { stdio: 'ignore' })
      const javaPath = javac.includes('/') ? join(dirname(javac), 'java') : 'java'
      if (javac.includes('/') && !existsSync(javaPath)) continue
      return { javac, java: javaPath }
    } catch {}
  }
  if (process.env.CI) {
    throw new Error('no JDK on this runner: these tests compile and run the real Java playback classes, and skipping them here would make a green run prove nothing')
  }
  return null
}
