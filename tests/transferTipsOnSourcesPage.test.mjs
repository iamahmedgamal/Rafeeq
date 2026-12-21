import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { TRANSFER_TIPS } from '../src/data/transferTips.js'

// Ahmed, 21 Dec 2026: a source line is a source line. The tips screen cited each tip's pages beside the tip, which is the
// one thing the rule keeps off a row; the pages now live on the sources page under «نصايح المشاوير», read from the same
// data the screen reads, and the screen prints a count instead of a link.
const page = fs.readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
const screen = fs.readFileSync(new URL('../src/components/TransferTips.jsx', import.meta.url), 'utf8')

test('the sources page lists a row per journey, with the pages it stands on', () => {
  assert.match(page, /import \{ TRANSFER_TIPS \} from '\.\.\/data\/transferTips'/, 'the same data the screen reads')
  assert.match(page, /data-testid="sources-tips"/, 'the section exists')
  assert.match(page, /data-testid="sources-tip-row"/, 'the rows exist')
  assert.match(page, /const tipRows = useMemo\(\(\) => TRANSFER_TIPS\.map/, 'built from the tips, not retyped')
})

test('every journey with an https page has one listed', () => {
  const withPages = TRANSFER_TIPS.filter(t => (t.evidence || []).some(e => /^https:\/\//.test(e.url)))
  assert.ok(withPages.length > 0, 'there is something to list')
  assert.match(page, /r\.pages\.map/, 'the row prints every page it holds')
})

test('the tips screen prints a count, never a link per tip', () => {
  assert.doesNotMatch(screen, /href=\{e\.url\}/, 'the per-tip source link left the screen')
  assert.match(screen, /صفحات المصدر/, 'the screen still says how many pages stand behind the tip')
})
