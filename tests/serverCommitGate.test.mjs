// 200 is not proof the commit landed, on the server too.
//
// Firestore's :commit answers with an error status when the write was refused (a stale updateTime, a
// permission, a quota), so a handler that ignores the answer tells the client «تم» about a document
// that still holds the old value. Three handlers did exactly that: api/family.js answered 200 with a
// Pro expiry it never saved, and two propagation helpers dropped their commits with .catch(() => {}).
//
// This is a gate, not a report: a new :commit anywhere in api/ or workers/ whose answer nobody reads
// fails the suite, with the file and line.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const filesUnder = (dir) => {
  const out = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out.push(...filesUnder(full))
    else if (name.endsWith('.js')) out.push(full)
  }
  return out
}

// The statement that starts at `start`, ending where its parentheses balance again: a :commit call is
// often sixty lines long, and the check that follows it sits far past the line the call began on.
const statementEnd = (lines, start) => {
  let depth = 0
  let started = false
  for (let i = start; i < Math.min(lines.length, start + 200); i += 1) {
    for (const ch of lines[i]) {
      if (ch === '(') { depth += 1; started = true } else if (ch === ')') depth -= 1
    }
    if (started && depth <= 0) return i
  }
  return start
}

// A commit call is either the global fetch or an injected fetcher. Both are the same Firestore call, so both are held
// to the same rule: the answer is kept and read. The injected name is not an exemption - it is why server/ was never
// scanned, and server/ is 61 files of the same writes.
const COMMIT_CALL = /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*await\s+(?:fetch|fetcher)\(/

export const commitProblems = (file, lines) => {
  const problems = []
  lines.forEach((line, index) => {
    if (!line.includes(':commit`')) return
    const end = statementEnd(lines, index)
    const assigned = COMMIT_CALL.exec(line)
    if (!assigned) {
      problems.push(`${file}:${index + 1} is awaited without keeping the response`)
      return
    }
    const name = assigned[1]
    const after = lines.slice(end + 1, end + 9).join('\n')
    if (!new RegExp(`\\b${name}\\.(ok|status)\\b`).test(after)) problems.push(`${file}:${index + 1} never reads ${name}.ok`)
  })
  return problems
}

const SCANNED = ['api', 'workers', 'server']

const uncheckedCommits = (dirs = SCANNED) => {
  const problems = []
  for (const dir of dirs) {
    for (const file of filesUnder(dir)) problems.push(...commitProblems(file, readFileSync(file, 'utf8').split('\n')))
  }
  return problems
}

test('every :commit in api/, workers/ and server/ has its answer read', () => {
  const problems = uncheckedCommits()
  assert.deepEqual(problems, [], `unchecked commits:\n${problems.join('\n')}`)
})

test('server/ is scanned, not left out', () => {
  assert.deepEqual(uncheckedCommits(['server']), [], 'server/ has an unchecked commit')
  // The four files that call an injected fetcher are covered by the same rule, not skipped by name.
  for (const file of ['server/_filterReview.js', 'server/_paymentAlerts.js', 'server/_postEdits.js', 'server/_supportReplies.js']) {
    assert.ok(readFileSync(file, 'utf8').includes(':commit`'), `${file} still writes through :commit`)
    assert.deepEqual(commitProblems(file, readFileSync(file, 'utf8').split('\n')), [], `${file} stopped reading its answer`)
  }
})

test('the rule catches an injected fetcher that nobody reads', () => {
  assert.deepEqual(commitProblems('x.js', ['const a = await fetcher(`${b}:commit`, {})']), ['x.js:1 never reads a.ok'])
  assert.deepEqual(commitProblems('x.js', ['const a = await fetcher(`${b}:commit`, {})', 'if (!a.ok) return']), [])
  assert.deepEqual(commitProblems('x.js', ['await fetch(`${b}:commit`, {})']), ['x.js:1 is awaited without keeping the response'])
})

test('the family Pro sync answers a refused commit with a failure, not 200', () => {
  const family = readFileSync('api/family.js', 'utf8')
  const at = family.indexOf("action === 'sync_pro'")
  const block = family.slice(at, family.indexOf('return res.status(200).json({ ok: true, proExpiresAt })', at))
  assert.match(block, /if \(!proCommit\.ok\) return res\.status\(409\)/)
  assert.match(block, /تعذر تحديث صلاحية الأسرة/)
})

test('and the app shows that failure instead of swallowing it', () => {
  const pro = readFileSync('src/utils/pro.js', 'utf8')
  const redeem = pro.slice(pro.indexOf('export async function redeemPromoCode'), pro.indexOf('export async function syncFamilyPro'))
  assert.match(redeem, /await syncFamilyPro\(fid, \{ token \}\)/, 'the family sync is awaited, not fired and forgotten')
  assert.match(redeem, /catch \{ familySynced = false \}/, 'and a failure becomes a value, not a silent catch')
  assert.match(redeem, /familySynced/, 'which the caller gets back')
  assert.doesNotMatch(redeem, /sync_pro'[\s\S]{0,200}\.catch\(\(\) => \{\}\)/, 'the old fire-and-forget call is gone')

  const card = readFileSync('src/components/SubscriptionCard.jsx', 'utf8')
  assert.match(card, /r\?\.familySynced === false/, 'the promo screen reads it')
  assert.match(card, /صلاحية الأسرة ما اتزامنتش/, 'and says so in words')

  const household = readFileSync('src/components/FamilyHousehold.jsx', 'utf8')
  assert.match(household, /syncFamilyPro\(familyId\)/, 'opening the family screen retries it, which is what that sentence promises')
})
