import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// 9 Dec, main: the header's icon buttons measured 40x40 on every screen at 320 and 390. The tap floor is 44, so the
// shared .rf-icon-btn carries it once instead of per screen.
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
const transit = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')

test('the shared header icon button is 44x44', () => {
  const rule = css.match(/\.rf-icon-btn \{[^}]*\}/)[0]
  assert.match(rule, /width: 44px/)
  assert.match(rule, /height: 44px/)
  assert.match(css, /\.rf-icon-btn \{ flex-shrink: 0; min-width: 44px; \}/)
})

test('the community exit has its own row, not a fourth transit action', () => {
  const row = transit.match(/data-testid="transit-mini-actions"[\s\S]*?\n      <\/div>/)[0]
  assert.doesNotMatch(row, /اسأل مجرب/, 'the community link is a way out of the screen, not a transit action')
  // Muse removed that row from the transport screen on 13 Dec, so it is gone rather than moved. What it protected
  // still matters where a community exit exists: it is a way out of a screen, never a fourth action in a row of them.
  assert.doesNotMatch(transit, /data-testid="transit-community-exit"/, 'the community row is out of the transport screen')
  assert.doesNotMatch(transit, /transit-community-exit/, 'and nothing draws that row under another name')
})
