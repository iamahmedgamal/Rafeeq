import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Muse, 16 Dec 2026: the site is intro-only (Ahmed, 15 Dec) and /services, /schools and
// /transit 301 to /install in the middleware. The static about/help/support pages still
// carried nav links to those browsable sections, so a visitor tapping «الخدمات الحكومية»
// landed on the download page with no explanation. The nav now points at the download
// and support; the generator template carries the same nav so regeneration cannot undo it.
const BROWSABLE = /href="\/(services|schools|transit)(\/|")/
for (const file of ['public/about/index.html', 'public/help/index.html', 'public/support/index.html']) {
  test(`${file} has no browsable-section links`, () => {
    const html = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
    assert.ok(!BROWSABLE.test(html), file)
    assert.ok(html.includes('href="/install"'), file)
  })
}
test('the seo generator template carries the intro-only nav', () => {
  const gen = readFileSync(new URL('../scripts/gen-seo.mjs', import.meta.url), 'utf8')
  assert.ok(!gen.includes('<a href="/services/">الخدمات الحكومية</a><a href="/transit/">'))
})
