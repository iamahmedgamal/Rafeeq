// The panel's own rule is 44px on a phone and denser from sm: up. This walks the three screens that carry the
// daily work - the shell and user 360, subscriptions and payments, and the overview - and fails on any button
// or select still written at a text-xs size with no phone floor.
//
// The scanner walks each tag by hand instead of using /<button[^>]*>/: an onClick={()=>...} contains a '>', so
// the simple pattern stops inside the handler and never sees className. That is how 59 small targets survived
// earlier passes while a source scan reported 8.
//
// Every screen with a clickable element in the panel is in the list below; the ones not listed carry no small
// target at all, and ui.jsx is exempt because Button and Segmented size themselves and the table sort header is
// deliberately flat below md (tables render as cards there).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const PRIORITY = [
  'src/Admin.jsx', 'src/AdminPromos.jsx', 'src/admin/AdminOverview.jsx',
  'src/AdminTransit.jsx', 'src/AdminRadar.jsx', 'src/AdminDesk.jsx', 'src/AdminAudience.jsx',
  'src/AdminAutomation.jsx', 'src/admin/AdminAudio.jsx',
]
// src/admin/AdminNavigation.jsx is not here on purpose: the sidebar is deferred as its own piece of work
// (Ahmed, 11:46), and tests/tapTargetsMobile.test.mjs already pins that its rows stay untouched.

function tags(src, name) {
  const found = []
  for (const match of src.matchAll(new RegExp(`<${name}\\b`, 'g'))) {
    let i = match.index + match[0].length, depth = 0, quote = null
    while (i < src.length) {
      const ch = src[i]
      if (quote) { if (ch === quote) quote = null }
      else if (ch === '"' || ch === "'" || ch === '`') quote = ch
      else if (ch === '{' || ch === '(') depth += 1
      else if (ch === '}' || ch === ')') depth -= 1
      else if (ch === '>' && depth <= 0) { found.push(src.slice(match.index, i + 1)); break }
      i += 1
    }
  }
  return found
}

test('no button or select on the three daily screens is left under the phone floor', () => {
  const offenders = []
  for (const path of PRIORITY) {
    const src = read(path)
    for (const tag of [...tags(src, 'button'), ...tags(src, 'select')]) {
      if (tag.includes('min-h-11')) continue
      if (!/py-0\.5|py-1\b|py-1\.5|p-1\b|p-1\.5/.test(tag)) continue
      offenders.push(`${path}: ${tag.slice(0, 100)}`)
    }
  }
  assert.deepEqual(offenders, [])
})

test('the size resets on desktop instead of growing it', () => {
  for (const path of PRIORITY) {
    const src = read(path)
    assert.match(src, /min-h-11/, `${path} carries the phone floor`)
    assert.match(src, /sm:min-h-9/, `${path} resets it from sm: up`)
  }
})
