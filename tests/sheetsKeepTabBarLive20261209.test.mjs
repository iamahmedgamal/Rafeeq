import { fileURLToPath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

// The first-visit section guide is the one surface that leaves the tab bar live underneath it: a person reaching
// for another section must not have that tap land on «فهمت». The sheet therefore stops above the bar, measured from
// the bar itself. These tests keep that arrangement in place for the guide and for any sheet added later.

const SRC = new URL('../src/', import.meta.url)
const read = rel => fs.readFileSync(new URL(rel, SRC), 'utf8')

function walk (dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else if (/\.(jsx?|mjs)$/.test(entry.name)) out.push(full)
  }
  return out
}

const files = walk(fileURLToPath(SRC))
  .map(p => ({ rel: path.relative(fileURLToPath(SRC), p), text: fs.readFileSync(p, 'utf8') }))
  .filter(f => f.text.includes('role="dialog"'))

test('the tab bar names itself, so a sheet can measure where it ends', () => {
  const app = read('App.jsx')
  // 10 Dec (shell): the bar is a laid-out row under the scroller instead of a fixed overlay. It still carries the
  // class, because the section guide and the app itself measure it by that name.
  assert.match(app, /className=\{[^}]*'rf-tabbar relative z-30 shrink-0/, 'the bottom nav carries the rf-tabbar class')
  assert.match(app, /document\.querySelector\('\.rf-tabbar button\[data-tab=/, 'the app itself addresses the bar by that class')
})

test('the section guide stops above the bar instead of sitting on it', () => {
  const guide = read('components/SectionTutorial.jsx')
  assert.match(guide, /querySelector\('\.rf-tabbar'\)/, 'the guide measures the real bar')
  assert.match(guide, /getBoundingClientRect\(\)\.height/, 'the offset is the bar height, not a guess')
  assert.match(guide, /style=\{\{ bottom: barH \}\}/, 'the sheet bottom is the measured bar height')
  assert.match(guide, /useModal\([^)]*\{ liveBottom: true \}/, 'the bar keeps its taps: the sheet gives up the focus trap')
  assert.ok(!/fixed inset-0[^"]*role="dialog"/.test(guide), 'a full-viewport backdrop would cover the bar and eat the taps it is meant to keep')
})

test('no sheet that stops short of the bottom edge does so without measuring the bar', () => {
  // A dialog container that is pinned to the top edge (inset-x-0 top-0) but not to the bottom edge is a sheet that
  // leaves something live underneath. That something is the tab bar, so the file must read the bar's height.
  const offenders = files.filter(f => {
    const pinnedTopOnly = /fixed inset-x-0 top-0/.test(f.text)
    const pinnedToAllEdges = /fixed inset-0/.test(f.text)
    const measuresBar = /rf-tabbar/.test(f.text)
    return pinnedTopOnly && !pinnedToAllEdges && !measuresBar
  }).map(f => f.rel)
  assert.deepEqual(offenders, [], 'a sheet pinned to the top edge must measure .rf-tabbar and stop above it: ' + offenders.join(', '))
})

test('the guide paints above the bar it leaves live', () => {
  const guide = read('components/SectionTutorial.jsx')
  const app = read('App.jsx')
  const guideZ = Number((guide.match(/z-\[(\d+)\]/) || [])[1])
  const barZ = Number((app.match(/rf-tabbar[^']*z-(\d+)/) || [])[1])
  assert.ok(Number.isFinite(guideZ) && Number.isFinite(barZ), 'both layers state their z-index')
  assert.ok(guideZ > barZ, `the guide (z-${guideZ}) must paint over the bar (z-${barZ}) where it overlaps it`)
})
