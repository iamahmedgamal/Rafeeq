import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { walkDataFiles, scanText } from '../scripts/dataDays.mjs'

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
  ['src/data/brandLogosBatch2.js', 25, 'days in reader text are still numbers'],
  ['src/data/brandLogosCommons.js', 40, 'days in reader text are still numbers'],
  ['src/data/brandLogosCompanies.js', 12, 'days in reader text are still numbers'],
  ['src/data/brandLogosFirstParty.js', 24, 'days in reader text are still numbers'],
  ['src/data/busFareCoverage.js', 4, 'days in reader text are still numbers'],
  ['src/data/cairoBusTariffLines.js', 597, 'days in reader text are still numbers'],
  ['src/data/cairoCtaRoutes.js', 69, 'days in reader text are still numbers'],
  ['src/data/cairoPrintedStopKinds.js', 1, 'days in reader text are still numbers'],
  ['src/data/cairoTerminalCoverage.js', 1, 'days in reader text are still numbers'],
  ['src/data/cairoTerminals.js', 7, 'days in reader text are still numbers'],
  ['src/data/cairoTerminalStations.js', 134, 'days in reader text are still numbers'],
  ['src/data/ctaPrintedRoutes.js', 2, 'days in reader text are still numbers'],
  ['src/data/dailyCardDeck.js', 1, 'days in reader text are still numbers'],
  ['src/data/datasets.js', 4, 'days in reader text are still numbers'],
  ['src/data/egyptHolidays.js', 5, 'days in reader text are still numbers'],
  ['src/data/embassyChecks.js', 1, 'days in reader text are still numbers'],
  ['src/data/enrDatedReads.js', 3, 'days in reader text are still numbers'],
  ['src/data/enrSampleFares.js', 14, 'days in reader text are still numbers'],
  ['src/data/enrStations.js', 1, 'days in reader text are still numbers'],
  ['src/data/enrTimeConflicts.js', 4, 'days in reader text are still numbers'],
  ['src/data/gizaLines.js', 698, 'days in reader text are still numbers'],
  ['src/data/governance.js', 13, 'days in reader text are still numbers'],
  ['src/data/governorateTariffs.js', 22, 'days in reader text are still numbers'],
  ['src/data/hijriEgyptStarts.js', 4, 'days in reader text are still numbers'],
  ['src/data/nileBus.js', 1, 'days in reader text are still numbers'],
  ['src/data/officesDirectory.js', 774, 'days in reader text are still numbers'],
  ['src/data/officialOfficePlaces.js', 5, 'days in reader text are still numbers'],
  ['src/data/places.js', 7, 'days in reader text are still numbers'],
  ['src/data/prayerCountryCities.js', 1, 'days in reader text are still numbers'],
  ['src/data/prayerCountryOverrides.js', 8, 'days in reader text are still numbers'],
  ['src/data/prayerMethodScope.js', 1, 'days in reader text are still numbers'],
  ['src/data/productBrandFromSource.js', 5, 'days in reader text are still numbers'],
  ['src/data/schools.js', 42, 'days in reader text are still numbers'],
  ['src/data/schoolsEgyptSchoolsInfo.js', 2390, 'days in reader text are still numbers'],
  ['src/data/serviceOrder.js', 1, 'days in reader text are still numbers'],
  ['src/data/serviceRequestCases.js', 59, 'days in reader text are still numbers'],
  ['src/data/serviceResearch.js', 5, 'days in reader text are still numbers'],
  ['src/data/services.js', 174, 'days in reader text are still numbers'],
  ['src/data/serviceSourceMap.js', 112, 'days in reader text are still numbers'],
  ['src/data/servicesRemoved.js', 1, 'days in reader text are still numbers'],
  ['src/data/superjetSample.js', 2, 'days in reader text are still numbers'],
  ['src/data/superjetSample24.js', 2, 'days in reader text are still numbers'],
  ['src/data/timeZoneCountries.js', 1, 'days in reader text are still numbers'],
  ['src/data/transit.js', 521, 'days in reader text are still numbers'],
  ['src/data/utilityRates.js', 1, 'days in reader text are still numbers'],
  ['src/data/vaccineEvidence.js', 1, 'days in reader text are still numbers'],
  ['src/data/variants.js', 6, 'days in reader text are still numbers'],
  ['src/data/visaGuides.js', 28, 'days in reader text are still numbers'],
  ['src/data/visaGuidesNov30.js', 10, 'days in reader text are still numbers'],
  ['src/data/worship.js', 2, 'days in reader text are still numbers'],
])

const MACHINE = new Map([
  ['src/data/abroad.js', 1],
  ['src/data/assistantInfo.js', 1],
  ['src/data/boycottBrandReference.js', 1685],
  ['src/data/brandPolicyRelationships.js', 15],
  ['src/data/companyIdentityReference.js', 1],
  ['src/data/ctaPrintedRoutes.js', 1],
  ['src/data/dailyCardDeck.js', 1],
  ['src/data/egyptHolidays.js', 8],
  ['src/data/family.js', 20],
  ['src/data/gizaLines.js', 2],
  ['src/data/governance.js', 40],
  ['src/data/governorateTariffs.js', 14],
  ['src/data/nileBus.js', 1],
  ['src/data/officesDirectory.js', 3646],
  ['src/data/places.js', 13],
  ['src/data/productsSeed.js', 375],
  ['src/data/schools.js', 155],
  ['src/data/schoolsEgyptSchoolsInfo.js', 821],
  ['src/data/serviceResearch.js', 229],
  ['src/data/services.js', 130],
  ['src/data/serviceSourceMap.js', 1],
  ['src/data/transferTips.js', 36],
  ['src/data/transit.js', 1774],
  ['src/data/utilityRates.js', 7],
  ['src/data/variants.js', 37],
  ['src/data/visaGuides.js', 36],
  ['src/data/worship.js', 1],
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
  assert.ok(total <= 5847, `reader-text days went up: ${total} > 5847`)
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
