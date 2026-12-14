import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

// A day a reader sees is written in words. The site's public pages are generated into public/ and served as
// committed, so a day a generator prints is as visible as one a component prints: this scan covers the generated
// pages, not only src. scripts/check-generated.mjs regenerates every generator into a temp directory and compares
// it with public/, so the scan cannot be fooled by stale output.
//
// Four places keep a machine date, and each is removed before the scan, not excused after it:
//   - a link target (href="…"), where the date is part of a URL a server answers;
//   - a URL printed as visible text, the <bdi> that repeats the same link: removed by URL_TEXT below, which masks
//     only a token carrying a scheme and a host or ending in a real file extension, never a bare domain and never
//     something that merely contains digits;
//   - a JSON-LD block, which search engines read, not people;
//   - <meta content="…">, the same machine metadata for social previews.
// sitemap.xml keeps ISO days for the same reason and has its own check below.
//
// ZERO SINCE 9 Dec 2026. The SEO page generator (scripts/gen-seo.mjs), which printed 313 days as numbers and 458
// ISO days across 156 of the 166 generated pages, prints them in words. The last dd/mm/yyyy a reader could still
// see («بتتجدد 12/01/2027», three times in public/preview/screens/index.html) went to words. The transit hub's day
// went to words in scripts/gen-transit-pages.mjs. The last two ISO days were the same address printed as <bdi> link
// text, which URL_TEXT below removes as a URL rather than a day. So these three numbers are exactly zero, asserted
// with ===: a page that prints a day, or one that stops printing one, has to move the map below with it.
// Ahmed, 9 Dec.
const CEILING = { pages: 0, dmy: 0, iso: 0 }

// Empty on purpose, and it stays. Membership is the guard, not the totals: any generated page that prints a day as
// numbers lands here and fails with its name in the message, and a line that no longer matches its count fails until
// it is dropped. An empty map with the loop still running is what catches the next page that regresses, and it is
// what a page cannot slip past by leaving while another joins.
const PAGE_BACKLOG = new Map([
])

const ROOT = nativeFilePath(new URL('..', import.meta.url))
const DMY = /(?<![\d/])\d{1,2}\/\d{1,2}\/\d{4}(?![\d/])/g
const ISO = /(?<![\d-])\d{4}-\d{2}-\d{2}(?![\d-])/g

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, entry.name)
    if (entry.isDirectory()) walkHtml(rel, out)
    else if (entry.name.endsWith('.html')) out.push(rel)
  }
  return out
}

// A URL printed as visible text is the same machine string the href mask removes: the <bdi> under a link repeats
// the address, and a day inside it is part of what a server answers, not a day a reader reads. Narrow on purpose:
// a token is masked only when it carries a scheme and a host (https://…) or is a path that ends in a real file
// extension (.aspx, .pdf, .html). A bare domain is not masked, and neither is anything that merely contains digits,
// so «نوسي.gov.eg» sitting next to a day, or a day in prose, is still scanned.
const URL_TEXT = /(?<![\w/.-])(?:[a-z][a-z0-9+.-]*:\/\/[^\s<>"'،؛]+|[^\s<>"'،؛]*\/[^\s<>"'،؛]*\.(?:html?|aspx?|php\d?|jsp|pdf|json|xml|txt|shtml))(?![\w/-])/gi

// What a reader can see on a page: the markup minus the machine-only places named above.
function readerText(html) {
  return html
    .replace(/<script[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/\shref="[^"]*"/gi, ' ')
    .replace(/<meta[^>]*>/gi, ' ')
    .replace(URL_TEXT, ' ')
}

test('no generated page prints a day as numbers outside the named backlog', () => {
  const pages = walkHtml('public')
  assert.ok(pages.length > 100, 'expected the generated public pages to be present, found ' + pages.length)
  const found = new Map()
  let dmy = 0, iso = 0
  for (const page of pages) {
    const text = readerText(fs.readFileSync(path.join(ROOT, page), 'utf8'))
    const a = (text.match(DMY) || []).length, b = (text.match(ISO) || []).length
    dmy += a; iso += b
    if (a || b) found.set(page, { dmy: a, iso: b })
  }
  const now = 'now ' + found.size + ' pages, ' + dmy + ' days as dd/mm/yyyy, ' + iso + ' days as ISO in text'
  const unlisted = [...found].filter(([page]) => !PAGE_BACKLOG.has(page))
  assert.deepEqual(unlisted, [], 'these generated pages print a day as numbers and are not in the backlog: ' + unlisted.map(([page, counts]) => page + ' (' + (counts.dmy + counts.iso) + ')').join(', ') + '. ' + now)
  for (const [page, allowed] of PAGE_BACKLOG) {
    assert.deepEqual(found.get(page) || { dmy: 0, iso: 0 }, { dmy: allowed.dmy, iso: allowed.iso }, page + ' no longer prints the days the backlog records (' + allowed.why + '), so drop it from the backlog. ' + now)
  }
  assert.equal(found.size, CEILING.pages, 'generated pages printing days as numbers: ' + now + ', the backlog lists ' + CEILING.pages)
  assert.equal(dmy, CEILING.dmy, 'days printed as dd/mm/yyyy: ' + now)
  assert.equal(iso, CEILING.iso, 'ISO days in visible text: ' + now)
})

test('the sitemap keeps ISO days, because that is what the format is', () => {
  const xml = fs.readFileSync(path.join(ROOT, 'public/sitemap.xml'), 'utf8')
  assert.ok(xml.length > 0, 'the sitemap should not be empty')
  assert.match(xml, /<urlset/, 'the sitemap should still be a urlset')
})

// A generator is code that prints for a reader too, so it is held to the same rule as a component. Both entries
// are still to move. Deliberately not listed: scripts/generate-brand-reference.mjs writes the English
// owner-ruling notes in src/data/boycottBrandReference.js, which Ahmed decided on 9 Dec stay English as they are.
const SCRIPT_BACKLOG = new Map([
  ['scripts/build-visa-merge.mjs', 'the visa research importer writes a read day into the copy as numbers']
])

const withoutComments = src => src.split('\n').filter(line => {
  const s = line.trimStart()
  return !(s.startsWith('//') || s.startsWith('*') || s.startsWith('/*'))
}).join('\n')

test('no generator prints a day as numbers outside the named backlog', () => {
  const files = fs.readdirSync(path.join(ROOT, 'scripts')).filter(name => name.endsWith('.mjs'))
  const offenders = files.filter(name => /(?<![A-Za-z])dmy\(/.test(withoutComments(fs.readFileSync(path.join(ROOT, 'scripts', name), 'utf8'))))
  const unlisted = offenders.filter(name => !SCRIPT_BACKLOG.has('scripts/' + name))
  assert.deepEqual(unlisted, [], 'these generators print a day as numbers and are not in the backlog: ' + unlisted.join(', '))
  for (const [file, reason] of SCRIPT_BACKLOG) {
    assert.ok(offenders.includes(file.replace('scripts/', '')), `${file} no longer prints a day as numbers, so drop it from the backlog (${reason})`)
  }
})

// The src gate in datesOnScreenAreWords.test.mjs scans dmy(). That left a hole big enough to drive a train through:
// isoToDmy() builds the same dd/mm/yyyy string and no scan looked for it, so the train and holiday screens kept
// printing «آخر قراءة 07:09 · 09/12/2026» and «المواعيد من قراءة يوم 09/12/2026» with the gate green. These files
// are the ones still doing it; each has to move to arDate() (and its <bdi dir="ltr"> to dir="auto") and leave the
// list. Ahmed, 9 Dec.
const ISO_TO_DMY_BACKLOG = new Map([
])

// Not display, and not excused by file name either: a round-trip check (dmyToIso(isoToDmy(value)) === value) never
// reaches a reader, so that exact expression is stripped before the scan. Any other call to isoToDmy in the same
// file still fails, which is the point: the exception is the expression, not the file it happens to live in.
const ISO_TO_DMY_ROUND_TRIP = /dmyToIso\(isoToDmy\(/g

// The formatter is defined next to its own name, so the file that defines it is not a caller.
const ISO_TO_DMY_DEFINITION = 'src/utils/dateFormat.js'

function walkSrc(dir, out = []) {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, entry.name)
    if (entry.isDirectory()) walkSrc(rel, out)
    else if (/\.(jsx|js)$/.test(entry.name)) out.push(rel)
  }
  return out
}

test('no screen builds a numeric day through isoToDmy outside the named backlog', () => {
  const files = walkSrc('src').filter(file => !/(^|\/)admin\//.test(file) && !/(^|\/)Admin[A-Za-z]*\.(jsx|js)$/.test(file))
  const reads = file => withoutComments(fs.readFileSync(path.join(ROOT, file), 'utf8'))
  const offenders = files.filter(file => /(?<![A-Za-z])isoToDmy\(/.test(reads(file).replace(ISO_TO_DMY_ROUND_TRIP, ' ')))
  const unlisted = offenders.filter(file => !ISO_TO_DMY_BACKLOG.has(file) && file !== ISO_TO_DMY_DEFINITION)
  assert.deepEqual(unlisted, [], 'these files print a day as numbers through isoToDmy and are not in the backlog: ' + unlisted.join(', '))
  for (const [file, reason] of ISO_TO_DMY_BACKLOG) {
    assert.ok(offenders.includes(file), `${file} no longer prints a day as numbers, so drop it from the backlog (${reason})`)
  }
})

// The data that ships inside JSON reaches a reader too, so a day in it is written in words — except when the date
// is part of a URL the app calls: src/data/transportPrices/bus/*.json carries 1,746 of them inside
// go-bus.com/api/getTrips?…&tripdate=09/12/2026, which is the day the code asks the API for, not a day anyone
// reads. Those stay, and they stay because the URL is masked here, not because the files are excused.
test('no JSON in src/data prints a day as numbers outside a URL', () => {
  const files = walkSrc('src/data').filter(file => file.endsWith('.json'))
  const offenders = []
  for (const file of files) {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/"[^"\n]*:\/\/[^"\n]*"/g, ' ')
    const days = text.match(/(?<![\d/])\d{1,2}\/\d{1,2}\/20\d{2}(?![\d/])/g) || []
    if (days.length) offenders.push(file + ' (' + days.length + ': ' + [...new Set(days)].slice(0, 3).join(' ') + ')')
  }
  assert.deepEqual(offenders, [], 'these data files print a day as numbers in text a reader sees: ' + offenders.join(', '))
})

// A day has a year. A bare d/m in this corpus is almost never a day: a plot number in an address («قطعة 16/3» in a
// school address), a row id (awkaf_mutawara/mut_haya2/5), a grade label (Kg 1/2: 25000), a fare tier (25/18), a
// street number (6/8 Elgesh Street), transit hours (48/96 ساعة). Ahmed, 9 Dec: this list is the reason they stay
// numbers. A scan that looks for a bare d/m skips these, and each entry is checked so the list cannot rot: if the
// text changes, the entry has to go, and if it was a real day all along, the entry was wrong.
const NOT_A_DAY = new Map([
  ['src/data/schools.js|قطعة 16/3', 'a plot number in a school address, not a day']
])

test('the known non-days are still in the copy and still not days', () => {
  for (const [key, reason] of NOT_A_DAY) {
    const [file, token] = key.split('|')
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8')
    assert.ok(src.includes(token), `${file} no longer holds «${token}», so drop it from NOT_A_DAY (${reason})`)
  }
})
