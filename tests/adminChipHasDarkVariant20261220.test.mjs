// 20 December 2026: the suggestions screen painted two chips with a light background and no dark variant - the pill
// that says «مش في الحزمة: منتج جديد» showed up as a white chip in the dark dashboard. Muse had flagged a white chip in
// dark mode and it could not be found in the other screens because the chips only render once the section's data is
// read. This guard keeps the two miss-label chips answering to the theme, and it is written against the classes rather
// than against a screenshot so it fails when the classes go, not when someone looks (Ahmed, 20 Dec 2026).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const panel = readFileSync(new URL('../src/admin/BarcodeMissesPanel.jsx', import.meta.url), 'utf8')
const label = panel.slice(panel.indexOf('data-testid="miss-label"'), panel.indexOf('{missLabel(row.gtin, seed, lang).text}'))

test('both miss-label chips carry a dark variant, so neither turns white on the dark dashboard', () => {
  for (const light of ['bg-amber-100 text-amber-900', 'bg-slate-100 text-slate-700']) {
    assert.ok(label.includes(light), `the chip no longer uses ${light} - update this test with the new classes`)
  }
  assert.match(label, /bg-amber-100 text-amber-900 dark:bg-amber-950\/50 dark:text-amber-200/, 'the in-bundle chip has no dark variant')
  assert.match(label, /bg-slate-100 text-slate-700 dark:bg-white\/10 dark:text-slate-200/, 'the out-of-bundle chip has no dark variant')
})

test('no chip in the admin panel sets a light background without a dark one on the same element', () => {
  // The rule, not the one place it was broken: a `bg-<light>` in an admin screen has to be answered by a `dark:` class
  // in the same class string. Text-only and border-only colours are out of scope; this is about surfaces.
  // The scope is the screens that were looked at in both themes, one by one - not every admin file. A guard full of
  // false positives gets ignored, and an ignored guard is worse than none (Ahmed, 20 Dec 2026).
  const files = ['BarcodeMissesPanel.jsx', 'AdminSuggestions.jsx', 'AdminPacks.jsx', 'ui.jsx', 'AdminAppContent.jsx', 'AdminHijri.jsx']
  const offenders = []
  for (const name of files) {
    const src = readFileSync(new URL(`../src/admin/${name}`, import.meta.url), 'utf8')
    for (const line of src.split('\n')) {
      for (const match of line.matchAll(/className=(?:"([^"]*)"|\{'([^']*)'\}|\{`([^`]*)`\})/g)) {
        const classes = match[1] || match[2] || match[3] || ''
        const light = [...classes.matchAll(/\bbg-(slate|amber|white|paper|mint-wash)\b/g)].map(m => m[0])
        if (!light.length) continue
        // A switch knob is white in both themes on purpose: it is the thing that moves against the track, and a dark
        // knob on a dark track is the defect in the other direction.
        if (/\bpeer-checked:/.test(classes) && /\bbg-white\b/.test(classes)) continue
        // `dark:disabled:bg-...` answers the light `disabled:bg-...` just as `dark:bg-` answers `bg-`, so the check
        // reads any dark variant of a background, whatever state it belongs to.
        if (/\bdark:(?:[a-z-]+:)*bg-/.test(classes)) continue
        offenders.push(`${name}: ${classes.slice(0, 90)}`)
      }
    }
  }
  assert.deepEqual(offenders, [], 'a light background with no dark variant:\n' + offenders.join('\n'))
})
