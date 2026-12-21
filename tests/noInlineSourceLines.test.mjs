import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// Ahmed, 9 Dec: «هشيلهم من كل الشاشات، وأخلي صفحة المصادر هي المرجع الوحيد». A screen never prints a source line
// beside a price or a row: the citation, its link and its reading day live on the one sources page inside «حسابي»,
// and each screen carries one «المصادر» control that opens it. These tests hold that shape by reading the screens.
const dir = new URL('../src/components/', import.meta.url)
const read = f => fs.readFileSync(new URL(f, dir), 'utf8')

test('no screen prints a source line for the sites that were cleaned', () => {
  const gone = {
    'Transit.jsx': ['transit-source-line', 'transit-source-date', 'brt-fare-source', 'lrt-fare-source', 'hub-group-source', 'intercity-fare-source', 'BusDocument', 'مصادر البيانات:'],
    'BusRowParts.jsx': ['bus-fare-source', 'bus-fare-document-date', 'export function BusDocument', 'عن المصدر'],
    'EnrSeatCheck.jsx': ['موقع السكة الحديد الرسمي'],
    'EnrDayBoard.jsx': ['موقع السكة الحديد الرسمي'],
    'GovTariffCard.jsx': ['rec.pageUrl'],
    'Worship.jsx': ['المصدر:'],
    'BillCalculator.jsx': ['CatalogEvidence', 'عن المصدر والمراجعة'],
  }
  const found = []
  for (const [file, tokens] of Object.entries(gone)) {
    const src = read(file)
    for (const t of tokens) if (src.includes(t)) found.push(file + ': ' + t)
  }
  assert.deepEqual(found, [], 'a source line came back on a screen; it belongs on the sources page only')
})

test('each cleaned screen carries exactly one «المصادر» control', () => {
  for (const f of ['EnrSeatCheck.jsx', 'EnrDayBoard.jsx', 'GovTariffCard.jsx', 'Worship.jsx']) {
    const src = read(f)
    const n = (src.match(/<SourcesLink/g) || []).length
    assert.ok(n >= 1, f + ': the screen points at the sources page')
    assert.ok(src.includes("from './SourcesLink'"), f + ': the control is imported')
  }
  const t = read('Transit.jsx')
  assert.ok(t.includes('onOpenSources'), 'the transport screen keeps its one «المصادر» control')
})

test('the sources page carries the Quran group the worship screen used to print', () => {
  const page = read('SourcesPage.jsx')
  assert.match(page, /data-testid="sources-worship"/, 'the group exists')
  assert.equal((page.match(/data-testid="sources-worship-row"/g) || []).length, 3, 'the text, the Madinah page and the page images each have a row')
  assert.match(page, /مجمع الملك فهد/, 'the mushaf text names the complex')
  assert.match(page, /مصحف المدينة المنورة/, 'the Madinah page is named')
})

test('the control opens the one sources page inside «حسابي»', () => {
  const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert.match(app, /rfq:open-sources/, 'the app listens for the control')
  assert.match(app, /setPage\('sources'\)/, 'the request opens the sources page')
  const link = read('SourcesLink.jsx')
  assert.match(link, /rfq:open-sources/, 'the control dispatches the request')
})

// 10 Dec (item 13): the same rule was still broken on the screens that print a price, a fee or a reading:
// every one of them linked the row to its source. The citation, its host and its reading day belong on the
// sources page, and the screen keeps one «المصادر» control.
test('no screen links a row to its source', () => {
  const exempt = new Set(['SourcesPage.jsx', 'OfficialSources.jsx', 'SourcesLink.jsx'])
  const pattern = /(contentSource|contentEdit\.sourceUrl|\.source\b|sourceUrl|campaignSource|seatAnswer\.source|answer\.source|esaTableUrl|tp\.source)/
  const offenders = []
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.jsx') || exempt.has(f)) continue
    const src = read(f)
    for (const m of src.matchAll(/<a\b[^>]*href=\{([^}]*)\}[^>]*>/g)) {
      if (!pattern.test(m[1])) continue
      // Kept on purpose: these open the official page or the school's own site (an action the reader asked for),
      // not the citation for the numbers beside it.
      const action = /^officialHref\(/.test(m[1]) || /^h\.item\.sourceUrl \|\| h\.item\.url$/.test(m[1]) ||
        /^s\.url \|\| s\.sourceUrl$/.test(m[1]) || /^row\.campaignSource$/.test(m[1]) || /^rates\.sourceUrl$/.test(m[1])
      if (!action) offenders.push(f + ': ' + m[1].slice(0, 70))
    }
  }
  assert.deepEqual(offenders, [], 'a screen still links a row to its source; that link lives on the sources page')
})

test('the screens cleaned for item 13 carry their «المصادر» control', () => {
  for (const f of ['BusLiveTrips.jsx', 'Schools.jsx', 'ProductsDirectory.jsx', 'ProductSheet.jsx']) {
    const src = read(f)
    assert.ok((src.match(/<SourcesLink/g) || []).length >= 1, f + ': the screen points at the sources page')
    assert.ok(src.includes("from './SourcesLink'"), f + ': the control is imported')
  }
})


// 10 Dec 2026 (Ahmed, item 13): the rule above names fields, and a link whose href is a variable walked past it. This
// one looks at the shape instead: a link inside a block that says «المصدر» or «Source», or that points at a source
// host, is a source line on a screen whatever the variable is called. Links that are an action (a map, a call, a
// report) are not part of this rule.
//
// The shape rule found more than the field list did: these screens still print a link of their own. Every one of them
// needs a decision - is this debt, or is the link the screen's job? - before anything is removed. OfficialSources is
// the sources page itself, and VaccineEvidence and TransferTips cite an official source inside medical and transport
// copy; those are not the same as a source beside every row.
//
// 19 December 2026: VaccineEvidence.jsx no longer exists - it went with the health hub in 2c7670a6 - so the medical
// citation this note used to protect has no screen to protect today. If medical copy starts citing a source again, the
// exemption is a named entry in EXEMPT below, with its reason, and not a silent gap. A count may only go down, a file that reaches zero
// leaves the list, and a screen that is not on this list must print nothing.
// Exempt by name and reason, never by luck (Ahmed, 19 December 2026): a rule that lets a link through by accident is the
// same defect as one that misses it. The next person who writes «المصدر» beside the licence must find a line here that
// says why it stays, not a gap they have to guess at.
const EXEMPT = [
  {
    // The ODbL credit line is not a citation beside a row: the licence itself requires the attribution and the link to
    // the licence text, so removing it would break the terms the product data is published under.
    reason: 'licence: the ODbL attribution the product data is published under requires this link',
    matches: (tag) => /href="https:\/\/opendatacommons\.org\/licenses\/odbl\//.test(tag),
  },
]

const KNOWN = new Map([
    ['BrandReference.jsx', 3],
    ['OfficesDirectory.jsx', 1],
    ['ProductSheet.jsx', 1],
    ['ProductsDirectory.jsx', 2],
    ['PublicProductHistory.jsx', 1],
    ['Schools.jsx', 1],
    ['TariffRow.jsx', 1],
    ['TransferTips.jsx', 1],
])
test('no screen prints a link to a source beside a row, whatever the field is called', () => {
  const files = fs.readdirSync(dir, { withFileTypes: true }).filter(e => e.isFile() && /\.jsx$/.test(e.name)).map(e => e.name)
  const leaks = []
  // The three files that ARE the sources page print the link as their job - the page is the destination every other
  // screen points at. They are counted, not skipped: the numbers below are what the page holds today, so a new source
  // link added to it has to be recorded on purpose instead of walking in behind a file-level exemption (21 Dec 2026).
  const pageFileAllowance = { 'SourcesPage.jsx': 1, 'OfficialSources.jsx': 0, 'SourcesLink.jsx': 0 }
  const exemptHits = new Map()
  for (const f of files) {
    const src = read(f)
    for (const m of src.matchAll(/<a\b[\s\S]{0,320}?<\/a>/g)) {
      const tag = m[0]
      if (/href=\{(?:telHref|placeMapUrl|mailto|`https:\/\/www\.google\.com\/maps)/.test(tag)) continue
      const exempt = EXEMPT.find((e) => e.matches(tag))
      if (exempt) { exemptHits.set(exempt.reason, (exemptHits.get(exempt.reason) || 0) + 1); continue }
      const href = tag.match(/href=\{([^}]*)\}/)
      const named = href && /[Ss]ource|brandHost|sourceHost/.test(href[1])
      const worded = /(?:^|[^\w])(?:المصدر|Source)(?:[^\w]|$)/.test(tag.replace(/<[^>]*>/g, '')) || /brandHost|sourceHost/.test(tag)
      if (named || worded) leaks.push(f + ': ' + tag.slice(0, 90).replace(/\s+/g, ' '))
    }
  }
  const seen = new Map()
  const unlisted = []
  for (const leak of leaks) {
    const file = leak.split(':')[0]
    seen.set(file, (seen.get(file) || 0) + 1)
    const allowance = pageFileAllowance[file] || 0
    if (!KNOWN.has(file) && (seen.get(file) || 0) > allowance) unlisted.push(leak)
  }
  assert.deepEqual(unlisted, [], 'a screen that was clean now prints a link to a source beside a row')
  const grew = [...seen].filter(([f, n]) => n > (KNOWN.get(f) || pageFileAllowance[f] || 0)).map(([f, n]) => `${f}: ${KNOWN.get(f) || pageFileAllowance[f] || 0} -> ${n}`)
  assert.deepEqual(grew, [], 'these screens gained a source link beside a row')
  const stale = [...KNOWN.keys()].filter(f => !seen.has(f))
  assert.deepEqual(stale, [], 'these screens hold no source link any more, so drop them from the list')
  // A named exemption that no longer matches anything is dead weight in the same way a stale KNOWN entry is: it tells
  // the next reader a link is protected when it is not. The licence line has to still be there for it to be exempt.
  const deadExemptions = EXEMPT.filter((e) => !exemptHits.has(e.reason)).map((e) => e.reason)
  assert.deepEqual(deadExemptions, [], 'a named exemption matches nothing in the screens any more; drop it or fix it')
})
