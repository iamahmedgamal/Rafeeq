import test from 'node:test'
import assert from 'node:assert/strict'
import { worshipText, wt } from '../src/utils/worshipI18n.js'
import { ANDROID_ROOT, NO_NATIVE, androidRawDisplay } from './_nativeEnglish.mjs'

// Wiring coverage, replaced 20 Dec 2026 (Ahmed, through main): the earlier version
// looked for worship dictionary literals that no wt()/WorshipChrome.tr() call sat in
// front of. Its Android half was a literal scrape, and its web half did not recognise
// englishUiText() as a translator, so it reported strings that were already translated
// and said nothing about the Android screens it could not read. The measure is now the
// Android repo's own extraction: it reads every Arabic UI literal in Kotlin and which
// key each display call asks for, so a literal drawn without the dictionary is exactly
// what it reports. The web surface is measured by scripts/english-surface-coverage.mjs
// in its own test, against the dictionary each web call resolves at runtime.
test('Android surface: no Arabic UI text is drawn without the dictionary, read from Kotlin', { skip: ANDROID_ROOT ? false : NO_NATIVE }, () => {
  const { sites, raw } = androidRawDisplay()
  assert.ok(sites >= 2000, `the extractor measured only ${sites} lookup sites — extraction broke`)
  assert.deepEqual(raw, [])
})

test('Arabic is unchanged and English actually switches', () => {
  for (const ar of ['المواقيت', 'أذكار الصباح', 'المصحف', 'القبلة'])
    assert.equal(worshipText('ar', ar), ar)
  assert.equal(worshipText('en', 'المواقيت'), 'Prayer times')
  // wt reads the saved language at call time; with none saved it stays Arabic.
  assert.equal(wt('المواقيت'), 'المواقيت')
})
