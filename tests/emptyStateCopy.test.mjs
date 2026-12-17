import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

// 9 Dec: EmptyState carries the rule «every empty state says what to do next», but it is called from one
// screen while a dozen others print their own sentence. A rule guarded in one place is not a rule.
// This scanner looks for a string literal that is the whole text of a block element and reads as an empty
// state, anywhere under src/ outside EmptyState itself and outside the admin screens.
//
// emptyStateDebt.json is the list of places that still do it by hand. It is allowed to shrink and never to
// grow: a new offender fails the first test, and an entry that no longer matches fails the second, so
// migrating one screen means deleting its entry from the JSON.
const DEBT = new Set(JSON.parse(readFileSync('tests/emptyStateDebt.json', 'utf8')))
const PHRASES = /(مفيش|لسه مفيش|لا توجد بيانات|مفيش نتايج|مفيش حاجة|Nothing (yet|here|matches))/i
const TEXT_NODE = />\s*([^<>{}]{6,90})\s*</g

function jsxFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    const stat = statSync(path)
    if (stat.isDirectory()) { if (name !== 'admin') jsxFiles(path, out) }
    else if (/\.jsx$/.test(name) && !/^Admin/.test(name)) out.push(path.replaceAll('\\', '/'))
  }
  return out
}

function offenders() {
  const found = new Set()
  for (const file of jsxFiles('src')) {
    if (file.endsWith('components/ui/StateViews.jsx')) continue
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      for (const match of line.match(TEXT_NODE) || []) {
        if (!PHRASES.test(match)) continue
        const text = match.replace(/^>\s*|\s*<$/g, '').trim()
        if (text) found.add(file + '|' + text.slice(0, 34))
      }
      // A sentence wrapped in ts()/wt() is still the screen printing its own empty state, so the
      // wrapped whole text node counts exactly like the bare one it replaced.
      for (const match of line.matchAll(/>\s*\{\s*(?:ts|wt)\(\s*(['"])([^'"]{6,90})\1\s*(?:,|\))/g)) {
        if (!PHRASES.test(match[2])) continue
        const text = match[2].trim()
        if (text) found.add(file + '|' + text.slice(0, 34))
      }
    }
  }
  return found
}

test('no screen prints its own empty-state sentence outside EmptyState', () => {
  const added = [...offenders()].filter(entry => !DEBT.has(entry))
  assert.deepEqual(added, [], 'a screen prints its own empty-state copy; route it through EmptyState with a description and an action')
})

test('the empty-state debt list only shrinks', () => {
  const found = offenders()
  const stale = [...DEBT].filter(entry => !found.has(entry))
  assert.deepEqual(stale, [], 'these entries no longer match; delete them from emptyStateDebt.json so the list keeps shrinking')
})
