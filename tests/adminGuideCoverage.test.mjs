// The guide is only worth reading if every tab in the strip has a line in it, and if the line describes the screen
// as it stands today. Both halves are checked here: the strip in src/Admin.jsx against the entries in
// src/admin/AdminGuide.jsx, and the releases line against the review step the screen actually has.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const adminSrc = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
const guideSrc = readFileSync(new URL('../src/admin/AdminGuide.jsx', import.meta.url), 'utf8')

// Bidi marks are invisible in a diff and would make two identical labels compare unequal.
const norm = value => String(value).replace(/[\u200e\u200f\u061c\u202a-\u202e]/g, '').replace(/\s+/g, ' ').trim()

function navLabels() {
  const start = adminSrc.indexOf('const NAV=[')
  assert.ok(start > 0, 'the NAV block is not in src/Admin.jsx')
  const end = adminSrc.indexOf('].filter(x=>x[3])', start)
  assert.ok(end > start, 'the NAV block has no closing filter')
  const labels = []
  for (const line of adminSrc.slice(start, end).split('\n')) {
    const row = line.match(/^\s*\[\s*'[^']+'\s*,\s*(?:'([^']*)'|`([^`]*)`)/)
    if (row) labels.push(norm(row[1] ?? row[2]))
  }
  return labels
}

function guideRows() {
  return [...guideSrc.matchAll(/screen:\s*'([^']*)'/g)].map(m => norm(m[1]))
}

test('every tab in the strip has a line in the guide', () => {
  const labels = navLabels()
  assert.ok(labels.length >= 30, `expected the whole strip, parsed ${labels.length} tabs`)
  const titles = [...guideSrc.matchAll(/^\s*title:\s*'([^']*)'/gm)].map(m => norm(m[1]))
  const covered = new Set([...guideRows(), ...titles])
  const missing = labels.filter(label => !covered.has(label))
  assert.deepEqual(missing, [], `tabs with no guide entry: ${missing.join(' | ')}`)
})

test('the guide has no line for a screen that is not in the strip', () => {
  const labels = new Set(navLabels())
  const orphans = guideRows().filter(row => row && !labels.has(row))
  assert.deepEqual(orphans, [], `guide entries with no tab behind them: ${orphans.join(' | ')}`)
})

test('the four card states are explained once, in the guide', () => {
  const block = guideSrc.match(/const STATES = \[([\s\S]*?)\n\]/)
  assert.ok(block, 'the guide has no STATES list')
  const entries = [...block[1].matchAll(/^\s*\['([^']+)',\s*'([^']+)'\]/gm)]
  assert.equal(entries.length, 4, `expected four states, found ${entries.length}`)
  for (const [, title, body] of entries) assert.ok(body.length > 30, `state "${title}" has no explanation`)
  // The words the card itself draws have to be the words the guide uses.
  for (const word of ['لسه ما اتحمّلش', 'جاري التحميل', 'فشلت', 'فاضي']) {
    assert.ok(guideSrc.includes(word), `the guide never says «${word}»`)
  }
})

test('the releases line describes the review step and says saving publishes nothing', () => {
  const start = guideSrc.indexOf("screen: 'إصدارات التطبيق'")
  assert.ok(start > 0, 'the guide has no line for إصدارات التطبيق')
  const row = guideSrc.slice(start, guideSrc.indexOf("screen: '", start + 10))
  assert.match(row, /مراجعة/, 'the releases line does not mention the review step')
  assert.match(row, /مش بينشر/, 'the releases line does not say that saving publishes nothing')
  assert.match(row, /بناء/, 'the releases line does not explain the build numbers')
})
