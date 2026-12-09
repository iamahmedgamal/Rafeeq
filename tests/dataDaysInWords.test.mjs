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
  ['src/data/assistantInfo.js', 1, 'days in reader text are still numbers'],
  ['src/data/cairoPrintedStopKinds.js', 1, 'days in reader text are still numbers'],
  ['src/data/cairoTerminalCoverage.js', 1, 'days in reader text are still numbers'],
  ['src/data/cairoTerminals.js', 2, 'days in reader text are still numbers'],
  ['src/data/enrDatedReads.js', 2, 'days in reader text are still numbers'],
  ['src/data/gizaLines.js', 2, 'days in reader text are still numbers'],
  ['src/data/hijriEgyptStarts.js', 4, 'days in reader text are still numbers'],
  ['src/data/transit.js', 23, 'days in reader text are still numbers'],
  ['src/data/vaccineEvidence.js', 1, 'days in reader text are still numbers'],
  ['src/data/variants.js', 1, 'days in reader text are still numbers'],
  ['src/data/visaGuides.js', 3, 'days in reader text are still numbers'],
])

const MACHINE = new Map([
  ['src/data/abroad.js', 11],
  ['src/data/assistantInfo.js', 1],
  ['src/data/boycottBrandReference.js', 1685],
  ['src/data/brandPolicyRelationships.js', 15],
  ['src/data/busFareCoverage.js', 2],
  ['src/data/cairoBusTariffLines.js', 298],
  ['src/data/cairoCtaRoutes.js', 69],
  ['src/data/cairoTerminals.js', 1],
  ['src/data/cairoTerminalStations.js', 134],
  ['src/data/companyIdentityReference.js', 1],
  ['src/data/ctaPrintedRoutes.js', 1],
  ['src/data/dailyCardDeck.js', 1],
  ['src/data/egyptHolidays.js', 8],
  ['src/data/embassyChecks.js', 1],
  ['src/data/enrDatedReads.js', 1],
  ['src/data/enrSampleFares.js', 8],
  ['src/data/enrTimeConflicts.js', 2],
  ['src/data/family.js', 20],
  ['src/data/gizaLines.js', 641],
  ['src/data/governance.js', 46],
  ['src/data/governorateTariffs.js', 36],
  ['src/data/nileBus.js', 1],
  ['src/data/officesDirectory.js', 3646],
  ['src/data/places.js', 13],
  ['src/data/prayerCountryOverrides.js', 3],
  ['src/data/productBrandFromSource.js', 5],
  ['src/data/productsSeed.js', 375],
  ['src/data/schools.js', 175],
  ['src/data/schoolsEgyptSchoolsInfo.js', 2426],
  ['src/data/serviceRequestCases.js', 59],
  ['src/data/serviceResearch.js', 230],
  ['src/data/services.js', 281],
  ['src/data/serviceSourceMap.js', 113],
  ['src/data/superjetSample.js', 1],
  ['src/data/superjetSample24.js', 2],
  ['src/data/transferTips.js', 36],
  ['src/data/transit.js', 2151],
  ['src/data/utilityRates.js', 7],
  ['src/data/variants.js', 38],
  ['src/data/visaGuides.js', 61],
  ['src/data/visaGuidesNov30.js', 8],
  ['src/data/worship.js', 1],
])

// PROVENANCE is a day the data keeps and nothing reads: no file under src, api, server or scripts mentions the key,
// so it is neither text a person sees nor a machine date the code compares. Like MACHINE this is a register, not a
// ceiling: each file's count is recorded, growth and drop both fail until the number is updated, and a key that
// gains a reader moves to MACHINE_KEYS in the same patch with that reader named.
const PROVENANCE = new Map([
  ['src/data/brandLogosBatch2.js', 25],
  ['src/data/brandLogosCommons.js', 40],
  ['src/data/brandLogosCompanies.js', 12],
  ['src/data/brandLogosFirstParty.js', 24],
  ['src/data/cairoTerminals.js', 1],
  ['src/data/ctaPrintedRoutes.js', 1],
  ['src/data/dailyCardDeck.js', 1],
  ['src/data/datasets.js', 4],
  ['src/data/gizaLines.js', 1],
  ['src/data/governance.js', 6],
  ['src/data/places.js', 3],
  ['src/data/services.js', 22],
  ['src/data/superjetSample.js', 1],
  ['src/data/transit.js', 27],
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
  assert.ok(total <= 41, `reader-text days went up: ${total} > 41`)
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
    const pattern = new RegExp('\\b' + key + '\\b')
    for (const [file, text] of source) if (pattern.test(text)) read.push(`${key} read in ${file}`)
  }
  assert.deepEqual(read, [], 'a provenance key must have no reader under src/api/server/scripts, so move it to MACHINE_KEYS and name its reader: ' + read.join(', '))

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
