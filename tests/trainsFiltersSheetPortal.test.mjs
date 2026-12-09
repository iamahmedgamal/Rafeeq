import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/TrainsFilters.jsx', import.meta.url), 'utf8')

// Measured on the trains tab at 390: the filters sheet opened at y=7208 in a 7600px document, so the person tapped
// «فلاتر» and saw nothing. The tab renders inside the page wrapper, and rf-page-enter carries a filled transform,
// which makes that wrapper the containing block for a position:fixed child. The sheet is portalled to the body, so
// no ancestor transform can move it. Without this test the portal can be dropped again and nothing else fails:
// tests/trainsOneSearch.test.mjs only checks which filters the sheet holds, not where it is drawn.
test('the trains filters sheet is portalled to the body, not drawn inside the page', () => {
  assert.match(src, /import \{ createPortal \} from 'react-dom'/, 'TrainsFilters imports createPortal')
  assert.match(src, /return createPortal\(<div onClick=\{onClose\}/, 'the sheet opens through createPortal')
  assert.match(src, /, document\.body\)\s*\}\s*$/, 'the sheet is portalled to document.body')
  assert.doesNotMatch(src, /return <div onClick=\{onClose\}/, 'no sheet is returned inline into the page flow')
})

test('the sheet is still one dialog with its own title and its own test id', () => {
  assert.match(src, /role="dialog" aria-modal="true" aria-label=\{trEn\('فلترة القطارات'/, 'the sheet is a labelled modal dialog')
  assert.match(src, /data-testid="trains-filters"/, 'the sheet keeps the test id the tab looks for')
})
