import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// 21 Dec 2026: `.env.production` carrying VITE_FIREBASE_EMULATORS=1 reached main, and every deploy for four hours wired
// the shipped app to a Firebase Auth emulator on 127.0.0.1:9099 and Firestore on 127.0.0.1:8085. Sign-in opened a local
// address and no read reached the real project, so the dashboard was closed to every admin. The emulator flag is a local
// session's setting, never a production build's, and this test is the door that keeps it off main.
const root = new URL('../', import.meta.url)
const envProduction = fileURLToPath(new URL('.env.production', root))

test('a production build has no emulator flag', () => {
  if (!existsSync(envProduction)) return
  const body = readFileSync(envProduction, 'utf8')
  assert.equal(
    /VITE_FIREBASE_EMULATORS\s*=\s*1/.test(body),
    false,
    '.env.production sets VITE_FIREBASE_EMULATORS=1, so every deploy would send auth and Firestore to localhost'
  )
})

test('.env.production stays ignored, so a screenshot branch cannot add it again', () => {
  // It was ignored when it landed: `.env.*` was already in the file and the branch force-added it anyway. The rule is
  // therefore both halves - the pattern stays, and nothing un-ignores this name.
  const ignore = readFileSync(new URL('.gitignore', root), 'utf8')
  assert.match(ignore, /^\.env\.\*$/m, '.gitignore must keep ignoring .env.*')
  assert.equal(/^!\.env\.production$/m.test(ignore), false, 'no rule may un-ignore .env.production')
})
