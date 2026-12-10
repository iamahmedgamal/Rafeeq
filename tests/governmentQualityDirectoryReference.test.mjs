// The admin has to count the same links the app shows. A service whose only link is a public directory (psm,
// khadamatmisr) is not a service with nothing: the app shows the person a directory link, so the quality card must
// count it as a reference and must not report it as needing a source.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { BUILTIN } from '../src/data/services.js'
import { serviceOfficialLinks } from '../src/utils/officialLinks.js'

const panel = fs.readFileSync(new URL('../src/admin/GovernmentQuality.jsx', import.meta.url), 'utf8')
// The same buckets the admin counts, written here so the test reads as the screen does.
const reference = links => links.authority || links.portal || links.directory || null
const DIRECTORY_HOSTS = ['psm.gov.eg', 'khadamatmisr.gov.eg']
const hostOf = url => { try { return new URL(url).hostname.replace(/^www\./, '').toLowerCase() } catch { return '' } }

test('the screen reads the directory bucket and counts it as a reference', () => {
  // A registered link of any kind counts as a reference: the bucket (authority/portal/directory/other) is
  // presentation, not the condition for the count. Only a row with no link registered at all is missing a source.
  assert.match(panel, /hasReference:hasRegisteredLink\(row\)/)
  assert.ok(!panel.includes('referenceLink'), 'the old bucket-only condition is gone')
  assert.ok(!panel.includes('row.links.authority||row.links.portal||row.links.other'), 'the old chain that ignored the directory is gone')
})

test('the row shows the link the app shows, with its own label', () => {
  assert.match(panel, /const shownLink = links => links\.authority \|\| links\.portal \|\| links\.directory \|\| links\.other \|\| null/)
  assert.ok(panel.includes('row.shown?'), 'the row links to what the app puts in front of the person')
  assert.ok(panel.includes('row.shown.label||t('), 'the link is named the way the app names it, not just «المصدر»')
})

test('the reference stat no longer says the reference has to be a government page', () => {
  assert.ok(panel.includes("t('رابط جهة أو بوابة أو دليل عام','Public reference present')"))
})

test('every service that cites a public directory still has a reference', () => {
  const withDirectory = BUILTIN.filter(row => {
    const urls = [row.link, row.sourceUrl, ...(Array.isArray(row.extraSources) ? row.extraSources : [])].filter(url => /^https:/.test(String(url || '')))
    return urls.some(url => DIRECTORY_HOSTS.includes(hostOf(url)))
  })
  assert.ok(withDirectory.length > 0, 'the catalogue cites the public directory on some services')
  for (const row of withDirectory) {
    assert.ok(reference(serviceOfficialLinks(row)), `${row.id} cites a directory, so it is not missing a source`)
  }
})

test('a directory link on its own is still a link the screen can open', () => {
  const links = serviceOfficialLinks({ link: 'https://psm.gov.eg/Services/381' })
  const shown = links.authority || links.portal || links.directory || links.other || null
  assert.ok(shown && /^https:/.test(shown.url))
})
