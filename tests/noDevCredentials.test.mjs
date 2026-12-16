import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// A credential that reaches the browser bundle is published, whether or not the code path runs: the dashboard used
// to carry a dev sign-in button with a root address and a local password literal inside a build-time flag. The flag
// kept it off the screen and never kept it out of the file. This test reads every shipped module and fails on a
// sign-in helper that takes a password, or on a password literal sitting beside an address.
const files = []
const walk = dir => {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.join(dir, entry.name)
    if (entry.isDirectory()) { if (!['node_modules', 'dist', '.git'].includes(entry.name)) walk(rel); continue }
    if (/\.(js|jsx|mjs)$/.test(entry.name)) files.push(rel)
  }
}
walk('src')

test('no shipped module carries a dev sign-in hook', () => {
  const offenders = files.filter(rel => {
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8')
    return /__rfqDevSignIn|local-dev-only|signInWithEmailAndPassword/.test(text)
  })
  assert.deepEqual(offenders, [], `a dev sign-in path is still shipped: ${offenders.join(', ')}`)
})

test('no shipped module puts a password literal beside an address', () => {
  const offenders = files.filter(rel => {
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8')
    // The shape the removed button had: an address literal and a second string literal passed together as arguments.
    // The second literal must not itself be an address: a list of addresses is not a credential pair.
    return /['"][^'"]*@(gmail|googlemail)\.com['"]\s*,\s*['"][^'"@]{6,}['"]/.test(text)
  })
  assert.deepEqual(offenders, [], `an address and a password-looking literal sit together: ${offenders.join(', ')}`)
})
