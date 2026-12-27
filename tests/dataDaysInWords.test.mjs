import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { walkDataFiles, scanText, PROVENANCE_KEYS } from '../scripts/dataDays.mjs'

// Two counters, because src/data holds two kinds of day and only one of them may disappear.
//
// VISIBLE is a day inside text a person reads: a note, a description, a card line. It is written in words, and the
// ceiling is zero. Until every file is converted, the backlog below names what is left with the count it had when it
// was listed: a file may only go down, and a file that reaches zero must leave the list, so the list cannot go stale.
//
// MACHINE is a day the code reads: checkedAt, publishedAt, a date inside a source URL. It stays a number, because it
// is compared, sorted and formatted at render. Its count is not a ceiling, because a counter on data punishes honest
// data: every new verified card or fee row moves it. So the machine side is a registration, not a budget - each file
// that holds a machine day is named here with its exact count, growth and drop both fail until the number is
// updated, and every machine day must be written yyyy-mm-dd so the code can compare and format it. The total is
// printed as a report line and fails nothing. What protects Ahmed's rule is the VISIBLE side above: a day a reader
// sees is spelled, never counted.
//
// Written 9 Dec 2026 (Ahmed), after the boycott brand notes were spelled out.
const VISIBLE_BACKLOG = new Map([

])

const MACHINE = new Map([
  ['src/data/officialOfficePlaces.js', 970],
  ['src/data/abroad.js', 11],
  ['src/data/assistantInfo.js', 2],
  // 19 Dec 2026: 9331bf4a (Squizz and Dixie Mills from the barcode pass) added two dated brand rows: 2602 -> 2604.
  // Owner of that data: the web agent.
  // 19 Dec 2026: the Dixie Mills duplicate (BX736-001) was retired into BX320-003, so the reference
  // ships one fewer row and two fewer machine dates: 2604 -> 2602. Owner: the boycott classification agent.
  // 19 Dec 2026: four duplicate brand rows retired into their survivors: 2602 -> 2598.
  ['src/data/boycottBrandReference.js', 2620],
  ['src/data/brandLogosMuse.js', 1],
  ['src/data/brandPolicyRelationships.js', 15],
  ['src/data/busFareCoverage.js', 3],
  ['src/data/cairoBusTariffLines.js', 298],
  ['src/data/cairoCtaRoutes.js', 69],
  ['src/data/cairoPrintedStopKinds.js', 1],
  ['src/data/cairoTerminalCoverage.js', 1],
  ['src/data/cairoTerminals.js', 1],
  ['src/data/cairoTerminalStations.js', 134],
  ['src/data/companyIdentityReference.js', 1],
  ['src/data/dataAuditReport.generated.js', 102],
  ['src/data/ctaPrintedRoutes.js', 2],
  ['src/data/dailyCardDeck.js', 1],
  ['src/data/egyptHolidays.js', 8],
  // 27 Dec 2026: the generated national holidays for 2028-2032 add 42 machine dates in a new file, each row
  // a date the generator wrote. The hand-made table above it keeps its own count.
  ['src/data/egyptHolidaysGenerated.js', 42],
  ['src/data/embassyChecks.js', 1],
  ['src/data/enrDatedReads.js', 3],
  ['src/data/enrSampleFares.js', 8],
  ['src/data/enrTimeConflicts.js', 2],
  ['src/data/gizaLines.js', 642],
  ['src/data/governance.js', 46],
  ['src/data/governorateTariffs.js', 36],
  ['src/data/microbusLines.js', 93],
  ['src/data/hijriEgyptStarts.js', 11],
  ['src/data/nileBus.js', 1],
  ['src/data/nurseriesGiza.js', 1023],
  ['src/data/officialPoints.js', 1],
  // 19 Dec 2026: office-058 (مرور حدائق الأهرام) merged into office-1553, so its one coordinate date left: 42 -> 41.
  ['src/data/places.js', 41],
  ['src/data/offices/ambulance.js', 14],
  ['src/data/publishedAddresses.js', 1],
  ['src/data/offices/civil.js', 70],
  ['src/data/offices/directorate.js', 27],
  ['src/data/offices/electricity.js', 363],
  ['src/data/offices/gas.js', 33],
  ['src/data/offices/government.js', 5],
  ['src/data/offices/health.js', 652],
  ['src/data/offices/insurance.js', 575],
  // 24 Dec 2026: the offices merge brings the coordinate pass's own read dates with it, 930 rows stamped
  // 2026-11-30 (two per row: the read date and the source check), and 40 water rows that borrow a
  // coordinate from an office already verified. Owner of that data: the reference-data agent.
  ['src/data/offices/officialPlacesExtra.js', 1860],
  ['src/data/offices/waterCoordinates.js', 40],
  ['src/data/offices/notary.js', 560],
  ['src/data/offices/passport.js', 16],
  ['src/data/offices/police.js', 25],
  ['src/data/offices/post.js', 1],
  ['src/data/offices/rta.js', 299],
  ['src/data/offices/school.js', 477],
  ['src/data/offices/tax.js', 347],
  ['src/data/offices/traffic.js', 22],
  ['src/data/offices/water.js', 153],
  ['src/data/prayerCountryOverrides.js', 3],
  // 19 Dec 2026: 9331bf4a added four dated product rows in the same pass: 150 -> 154. Owner: the web agent.
  // 19 Dec 2026: the pack-image pass added 331 dated rows, each read off the pack front for its barcode:
  // 154 -> 485. Owner of that data: the boycott classification agent.
  // 19 Dec 2026: the first fame pass added 23 dated rows, each confirmed on the brand's own product page:
  // 485 -> 508. Owner of that data: the boycott classification agent.
  // 19 Dec 2026: the second pack-image batch added 69 dated rows: 508 -> 577.
  // Owner of that data: the boycott classification agent.
  // 19 Dec 2026: the merged confirmed-brand file added 74 dated rows: 577 -> 651.
  // Owner of that data: the boycott classification agent.
  // 19 Dec 2026: twelve barcodes were stored twice; merged to one row each, both sources kept: 651 -> 639.
  // 19 Dec 2026: five rows claimed a pack photo the record page does not carry: 639 -> 634.
  ['src/data/productBrandFromSource.js', 660],
  ['src/data/productsSeed.js', 375],
  // 20 Dec 2026: the Japanese-schools check re-dated the rows sourced from the EJS page to 2026-12-20, and rows that
  // carried no checkedAt at all gained one: 194 -> 195. One duplicate row was removed in the same pass.
  ['src/data/schools.js', 195],
  ['src/data/schoolsEgyptSchoolsInfo.js', 2426],
  ['src/data/serviceRequestCases.js', 58],
  ['src/data/serviceResearch.js', 218],
  // 27 Dec 2026: every fee row with no price now carries `sourceCheckedAt` — the day its page was read — and the
  // national ID card carries two channel lists whose rows carry `sourceDate`: 279 -> 354. These are machine dates on
  // evidence, not reader text; the reader-text backlog above is unchanged.
  ['src/data/services.js', 354],
  ['src/data/serviceSourceMap.js', 109],
  ['src/data/superjetSample.js', 1],
  ['src/data/superjetSample24.js', 2],
  // 17 Dec 2026: the bundle's generated «تحيا مصر» timetable — 551 trains, each carrying its own read date
  // and source URL, 1,653 machine dates in all. Reader text in the same file is spelled (see VISIBLE).
  ['src/data/tahyaMisrTrains.js', 1653],
  ['src/data/transferTips.js', 36],
  // 17 Dec 2026: the night bundle's refreshed train timetable adds 18 reads stamped 2026-12-17 and
  // 3 sample days on 2026-12-20, and drops a few November reads (11-26 483->480, 11-27 263->257,
  // 12-09 51->50): 2767 -> 2778. The count follows the data, not the other way round.
  ['src/data/transit.js', 2778],
  ['src/data/utilityRates.js', 7],
  ['src/data/vaccineEvidence.js', 1],
  ['src/data/variants.js', 38],
  ['src/data/visaGuides.js', 64],
  ['src/data/visaGuidesNov30.js', 8],
  ['src/data/worship.js', 1],
])

// PROVENANCE is a day the data keeps and nothing reads: no file under src, api, server or scripts reaches the field
// (x.key or x['key']), so it is neither text a person sees nor a machine date the code compares. Like MACHINE this is a
// register, not a ceiling: each file's count is recorded, growth and drop both fail until the number is updated, and a
// key that gains a reader moves to MACHINE_KEYS in the same patch with that reader named.
const PROVENANCE = new Map([
  ['src/data/brandLogosBatch2.js', 24],
  ['src/data/brandLogosCommons.js', 40],
  ['src/data/brandLogosMuse.js', 50],
  ['src/data/brandLogosCompanies.js', 12],
  ['src/data/brandLogosFirstParty.js', 24],
  ['src/data/cairoTerminals.js', 1],
  ['src/data/dailyCardDeck.js', 1],
  ['src/data/datasets.js', 4],
  ['src/data/gizaLines.js', 1],
  ['src/data/governance.js', 6],
  // 20 Dec 2026: microbusLines.js holds no provenance date any more, so it left this register.
  ['src/data/places.js', 3],
  ['src/data/services.js', 22],
  ['src/data/superjetSample.js', 1],
  ['src/data/transit.js', 26],
  ['src/data/variants.js', 4],
])

const files = walkDataFiles('src/data')

test('a day in text a person reads is spelled, so the visible backlog only shrinks', () => {
  const found = new Map()
  for (const file of files) {
    const { visible } = scanText(fs.readFileSync(file, 'utf8'))
    if (visible.length) found.set(file, visible)
  }
  const unlisted = [...found.keys()].filter(f => !VISIBLE_BACKLOG.has(f))
  assert.deepEqual(unlisted, [], 'these data files print a day as numbers in text a person reads: ' + unlisted.join(', '))
  const grew = []
  for (const [file, list] of found) {
    const allowed = VISIBLE_BACKLOG.get(file)
    if (allowed !== undefined && list.length > allowed) grew.push(`${file}: ${allowed} -> ${list.length}`)
  }
  assert.deepEqual(grew, [], 'these files gained a numeric day in reader text: ' + grew.join(', '))
  const stale = [...VISIBLE_BACKLOG.keys()].filter(f => !found.has(f))
  assert.deepEqual(stale, [], 'these files hold no numeric day in reader text any more, so drop them from the backlog: ' + stale.join(', '))
  const total = [...found.values()].reduce((a, list) => a + list.length, 0)
  assert.ok(total <= 0, `reader-text days went up: ${total} > 0`)
})

test('the machine dates in src/data are registered and written as days', () => {
  const unlisted = []
  const stale = []
  const drifted = []
  const notIso = []
  const seen = new Set()
  let total = 0
  for (const file of files) {
    const { machine, machineList } = scanText(fs.readFileSync(file, 'utf8'))
    for (const { line, token } of machineList) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(token)) notIso.push(`${file}:${line} ${token}`)
    }
    if (!machine) continue
    seen.add(file)
    total += machine
    const recorded = MACHINE.get(file)
    if (recorded === undefined) unlisted.push(`${file}: ${machine}`)
    else if (recorded !== machine) drifted.push(`${file}: registered ${recorded}, now ${machine}`)
  }
  for (const file of MACHINE.keys()) if (!seen.has(file)) stale.push(file)
  assert.deepEqual(notIso, [], 'these machine dates are not written as yyyy-mm-dd, so the code cannot compare or format them: ' + notIso.join(', '))
  assert.deepEqual(unlisted, [], 'these data files hold a machine date and are not registered, so nothing tells a reviewer the day arrived: ' + unlisted.join(', '))
  assert.deepEqual(stale, [], 'these files hold no machine date any more, so drop them from the register: ' + stale.join(', '))
  assert.deepEqual(drifted, [], 'these files changed their machine-date count, so set the register to the new number: ' + drifted.join(', '))
  console.log(`machine dates in src/data: ${total} across ${seen.size} files (report only, no ceiling)`)
})

function sourceFilesUnder(dir) {
  const out = []
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (p.split(path.sep).join('/') === 'src/data') continue
      out.push(...sourceFilesUnder(p))
    } else if (/\.(js|jsx|mjs)$/.test(entry.name)) out.push(p)
  }
  return out
}

test('a provenance date is a day nothing reads, and its register cannot grow', () => {
  const source = ['src', 'api', 'server', 'scripts']
    .flatMap(sourceFilesUnder)
    .filter(f => f.split(path.sep).join('/') !== 'scripts/dataDays.mjs') // the register names every key; it reads none
    .map(f => [f, fs.readFileSync(f, 'utf8')])
  const read = []
  for (const key of PROVENANCE_KEYS) {
    // A reader is a field access on an object - x.key or x['key'] - not the word itself: 'start' and 'effective' are
    // ordinary English words that appear in a hundred files without anyone reading this field. Changed 9 Dec 2026
    // (Ahmed: a word match is not the measure; the field access is).
    const patterns = [new RegExp('\\.' + key + '\\b'), new RegExp('\\[\\s*[\'"]' + key + '[\'"]\\s*\\]')]
    for (const [file, text] of source) if (patterns.some(p => p.test(text))) read.push(`${key} read in ${file}`)
  }
  assert.deepEqual(read, [], 'a provenance key must have no field access under src/api/server/scripts, so move it to MACHINE_KEYS and name its reader: ' + read.join(', '))

  const unlisted = []
  const stale = []
  const drifted = []
  const seen = new Set()
  let total = 0
  for (const file of files) {
    const { provenance } = scanText(fs.readFileSync(file, 'utf8'))
    if (!provenance) continue
    seen.add(file)
    total += provenance
    const recorded = PROVENANCE.get(file)
    if (recorded === undefined) unlisted.push(`${file}: ${provenance}`)
    else if (recorded !== provenance) drifted.push(`${file}: registered ${recorded}, now ${provenance}`)
  }
  for (const file of PROVENANCE.keys()) if (!seen.has(file)) stale.push(file)
  assert.deepEqual(unlisted, [], 'these data files hold a provenance date and are not registered: ' + unlisted.join(', '))
  assert.deepEqual(stale, [], 'these files hold no provenance date any more, so drop them from the register: ' + stale.join(', '))
  assert.deepEqual(drifted, [], 'these files changed their provenance-date count, so set the register to the new number: ' + drifted.join(', '))
  console.log(`provenance dates in src/data: ${total} across ${seen.size} files (report only, no ceiling)`)
})

test('a constant that holds a day is owned by its name, so the day is not mistaken for reader text', () => {
  assert.equal(scanText("export const checkedAt = '2026-12-09'\n").machine, 1, 'a const named like a machine key holds a machine day')
  assert.equal(scanText("export const PROBE_CHECKED_AT = '2026-12-09'\n").visible.length, 1, 'a const with any other name still counts as a reader-text day, so the backlog above catches it')
})
