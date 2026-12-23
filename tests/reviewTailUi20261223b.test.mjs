// Muse review abfedec0 items 30-33: four surfaces whose chrome was pinned to Arabic while the screen around them
// follows the reader - a route card with a fixed direction, a rank badge's spoken label, the share button's own words,
// and the fallback line for a missing departure time.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

import { englishUiText } from '../src/utils/englishUiText.js'

const root = new URL('../', import.meta.url)
const read = p => fs.readFileSync(new URL(p, root), 'utf8')

test('the route card turns with the reader', () => {
  const src = read('src/components/RouteAnswerCard.jsx')
  assert.doesNotMatch(src, /<section dir="rtl"/)
  assert.match(src, /dir=\{getSavedLang\(\) === 'en' \? 'ltr' : 'rtl'\}/)
})

test('the rank badge is spoken in the reader’s language', () => {
  const src = read('src/components/RankInsignia.jsx')
  assert.match(src, /getSavedLang\(\) === 'en' \? `\$\{rank\.label\} — from \$\{rank\.min\} points`/)
  assert.match(src, /: `\$\{rank\.label\} — من \$\{rank\.min\} نقطة`/)
})

test('the share button says what it is doing in the reader’s language', () => {
  const src = read('src/components/ShareCardButton.jsx')
  assert.match(src, /const en = lang === 'en'/)
  assert.match(src, /en \? 'The card could not be prepared\. Try again\.' : 'الكارت ما اتجهزش\. جرّب تاني\.'/)
  assert.match(src, /en \? 'Preparing the card…' : 'جاري تجهيز الكارت…'/)
  assert.match(src, /lang = getSavedLang\(\)/)
})

test('a missing departure time is named in the reader’s language', () => {
  const src = read('src/components/NileBusCard.jsx')
  assert.doesNotMatch(src, /const MISSING = 'راجع الشركة'/)
  assert.match(src, /const missingLabel = \(\) => englishUiText\('راجع الشركة'\)/)
  assert.equal(englishUiText('راجع الشركة', 'en'), 'Check with the operator')
  assert.equal(englishUiText('راجع الشركة', 'ar'), 'راجع الشركة')
})
