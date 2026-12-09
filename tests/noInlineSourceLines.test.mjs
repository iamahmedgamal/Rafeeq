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
  assert.equal((page.match(/data-testid="sources-worship-row"/g) || []).length, 2, 'both Quran sources have a row')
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
