// Muse review abfedec0 items 23 and 26: a battery guide that was Arabic-only in both languages, and a search summary
// that printed the normalised key instead of the station the person typed.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

import { englishUiText } from '../src/utils/englishUiText.js'

const root = new URL('../', import.meta.url)
const read = p => fs.readFileSync(new URL(p, root), 'utf8')

test('the battery steps speak the reader’s language', () => {
  const src = read('src/components/NotificationHealth.jsx')
  assert.match(src, /function batteryGuide\(m, en = false\)/)
  assert.match(src, /note=\{batteryGuide\(v\.manufacturer, getSavedLang\(\) === 'en'\)\}/)
  assert.equal(englishUiText('افتح', 'en'), 'Open')
  // The English branch names the phone's own menu, not a transliteration of the Arabic one.
  const english = src.match(/\? '([^']*Battery saver[^']*)'/)
  assert.ok(english, 'the Xiaomi steps have an English branch')
  assert.match(english[1], /No restrictions/)
  assert.doesNotMatch(english[1], /[\u0600-\u06FF]/)
})

test('the search summary prints the station, not its normalised key', () => {
  const src = read('src/components/RailJourneyFinder.jsx')
  assert.match(src, /fromName: wanted\.from \|\| ''/)
  assert.match(src, /ampm: search\.fromName \|\| search\.from/)
  assert.match(src, /ampm: search\.toName \|\| search\.to/)
})
