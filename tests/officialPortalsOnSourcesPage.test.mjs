import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// Ahmed, 21 Dec 2026: «OfficialSources تتدمج في صفحة المصادر». The portals screen is a list of sources and the sources
// page is the list of sources - two places for one thing is the defect being removed. The rows are drawn on the page,
// read from the same hook the screen reads, and the screen keeps only what a row is for: the portal itself.
const page = fs.readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
const screen = fs.readFileSync(new URL('../src/components/OfficialSources.jsx', import.meta.url), 'utf8')

test('the sources page draws the official portals from the hook the screen reads', () => {
  assert.match(page, /import \{ usePublishedSources \} from '\.\.\/utils\/publishedAreas'/, 'one source of truth for the rows')
  assert.match(page, /data-testid="sources-official"/, 'the section exists')
  assert.match(page, /data-testid="sources-official-row"/, 'the rows exist')
  assert.match(page, /officialPortals\.map/, 'and come from that hook')
})

test('the portals screen stops carrying the source link on each row', () => {
  assert.doesNotMatch(screen, /مصدر التعديل/, 'the per-row source label left the screen')
  assert.match(screen, /arDate\(source\.date\)/, 'the row still names the day the edit was read')
})
