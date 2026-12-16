import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { TAB_SOURCES, adminSourcesForTab } from '../src/admin/readBudget.js'

const admin = fs.readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
const gated = (() => {
  const m = admin.match(/GATED_TABS=new Set\(\[([^\]]*)\]\)/)
  assert.ok(m, 'the console declares which sections ask before they read')
  return m[1].split(',').map(s => s.trim().replace(/^'|'$/g, '')).filter(Boolean).sort()
})()

// The gate exists to protect the free daily quota, not to stand between the owner and a screen. So it belongs on
// the sections whose cold open costs a page of documents, and nowhere else: every other section reads its own
// settings document or fetches its own data after mounting, which is a read the owner asked for by opening it.
test('the sections that ask before they read are exactly the ones whose cold open costs a page', () => {
  const costly = Object.keys(TAB_SOURCES).filter(t => t !== 'home' && adminSourcesForTab(t).length > 1).sort()
  assert.deepEqual(gated, costly, `gated ${gated.join(',')} vs costly ${costly.join(',')}`)
  assert.ok(!gated.includes('home'), 'home reads a count and the settings doc, so it loads on open')
})

test('a section that is not gated mounts on open, with no button in the way', () => {
  assert.match(admin, /tab==='home'\|\|!GATED_TABS\.has\(tab\)\|\|openedTabs\.has\(tab\)/,
    'ungated tabs render without being added to openedTabs first')
})
