import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { arDate } from '../src/utils/dateFormat.js'

// Direction roots follow the chosen language (Ahmed, 17 Dec 2026): expenses,
// goals and every vault root (status/intro/locked/main + body-level portals)
// must flip to LTR in English instead of pinning RTL, and vault dates must
// read in English in English mode. Arabic stays exactly as before.
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')

test('expenses and goals roots follow the language', () => {
  const expenses = read('src/components/Expenses.jsx')
  assert.match(expenses, /dir=\{lang==='en'\?'ltr':'rtl'\}/)
  assert.doesNotMatch(expenses, /space-y-4 break-words" dir="rtl"/)
  const goals = read('src/components/Goals.jsx')
  assert.match(goals, /<section className="space-y-4" dir=\{en\?'ltr':'rtl'\}>/)
  assert.doesNotMatch(goals, /dir="rtl"/)
  assert.doesNotMatch(goals, /text-left/)
})

test('every vault root and portal follows the language', () => {
  const vault = read('src/components/Vault.jsx')
  const roots = vault.match(/dir=\{lang==='en'\?'ltr':'rtl'\}/g) || []
  assert.equal(roots.length, 6) // status, intro, locked, main, view portal, crop portal
  assert.doesNotMatch(vault, /text-right/)
  // Print window follows the saved language too, not a pinned Arabic page.
  assert.match(vault, /<html dir="\$\{printLang==='en'\?'ltr':'rtl'\}" lang="\$\{printLang\}">/)
})

test('vault dates read in the chosen language', () => {
  const vault = read('src/components/Vault.jsx')
  assert.doesNotMatch(vault, /arDate\((?:d\.expiry|new Date\(keptCopy\.at\))\)/)
  // 17 Dec 2026: the approved vault reminder wording (Muse, 16 Dec, kept through the night-bundle merge) reads
  // «expires today / tomorrow / in {days} days» and carries no date, so the reminder itself no longer calls arDate.
  // The document row, the expiring list and the kept-copy line still print their date in the chosen language:
  // three call sites, not five. The wording is approved, so the count follows it.
  assert.equal((vault.match(/arDate\([^\n]*?,lang\)/g) || []).length, 3)
  assert.match(vault, /arDate\(doc\.expiry,printLang\)/)
  assert.equal(arDate('2027-01-05'), '5 يناير 2027')
  assert.equal(arDate('2027-01-05', 'en'), '5 January 2027')
  assert.equal(arDate('05/01/2027', 'en'), '5 January 2027')
  assert.equal(arDate(new Date(2027, 11, 31), 'en'), '31 December 2027')
  assert.equal(arDate(''), '')
})
