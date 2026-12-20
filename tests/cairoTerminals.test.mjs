import test from 'node:test'
import assert from 'node:assert/strict'

// Covers the printed terminals card: the station list comes from src/data/cairoTerminalStations.js,
// the line counts from the Transport for Cairo survey joined in src/data/cairoTerminals.js, and the
// coverage line from src/data/cairoTerminalCoverage.js. Nothing here touches a carrier endpoint.

const norm = value => String(value)
  .replace(/\u0640/g, '')
  .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '')
  .replace(/[أإآ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/[()]/g, '')
  .replace(/\s+/g, ' ')
  .trim()

test('the card lists every printed station from the stations file, and keeps no second list', async () => {
  const fs = await import('node:fs')
  const src = fs.readFileSync(new URL('../src/components/CairoTerminalsCard.jsx', import.meta.url), 'utf8')
  const data = fs.readFileSync(new URL('../src/data/cairoTerminals.js', import.meta.url), 'utf8')
  assert.match(src, /cairoTerminalsWithLines\(\)/, 'the rows come from the join helper')
  assert.match(src, /cairoSurveyJoin\(\)/)
  assert.doesNotMatch(data, /export const CAIRO_TERMINALS = \[/, 'no second terminal list')
  const { cairoTerminalsWithLines } = await import('../src/data/cairoTerminals.js')
  const { CAIRO_TERMINAL_STATIONS } = await import('../src/data/cairoTerminalStations.js')
  const rows = cairoTerminalsWithLines()
  assert.equal(rows.length, CAIRO_TERMINAL_STATIONS.length)
  rows.forEach((row, index) => {
    assert.equal(row.id, CAIRO_TERMINAL_STATIONS[index].id, 'same order as the document')
    assert.equal(row.name, CAIRO_TERMINAL_STATIONS[index].name)
  })
})

test('a count sits on a row only where the name join was exact, and it is a positive whole number', async () => {
  const { CAIRO_TERMINAL_SURVEY_LINES, TFC_SURVEY_TERMINALS, cairoTerminalsWithLines } = await import('../src/data/cairoTerminals.js')
  const { CAIRO_TERMINAL_STATIONS } = await import('../src/data/cairoTerminalStations.js')
  const stations = new Map(CAIRO_TERMINAL_STATIONS.map(station => [station.id, station]))
  assert.ok(CAIRO_TERMINAL_SURVEY_LINES.length > 0)
  for (const row of CAIRO_TERMINAL_SURVEY_LINES) {
    const station = stations.get(row.stationId)
    assert.ok(station, `${row.stationId} is a printed station`)
    // The exactness is checkable without the feed: the station's printed name and the feed's own Arabic
    // name for the surveyed terminal must be the same name once normalised. A hand-made match fails here.
    assert.equal(norm(row.surveyNameAr), norm(station.name), `${row.stationId} matches on the name, not on a guess`)
    assert.ok(Number.isSafeInteger(row.lines) && row.lines > 0, `${row.stationId} carries a real count`)
    assert.ok(Number.isSafeInteger(row.stops) && row.stops > 0)
  }
  const counted = cairoTerminalsWithLines().filter(row => row.survey)
  assert.equal(counted.length, CAIRO_TERMINAL_SURVEY_LINES.length)
  assert.equal(new Set(CAIRO_TERMINAL_SURVEY_LINES.map(row => row.stationId)).size, CAIRO_TERMINAL_SURVEY_LINES.length, 'one count per station')
  assert.ok(CAIRO_TERMINAL_SURVEY_LINES.length < TFC_SURVEY_TERMINALS, 'the survey is larger than what reached a printed station')
})

test('the join numbers on the card are counted, and the card says a missing count is not zero lines', async () => {
  const fs = await import('node:fs')
  const src = fs.readFileSync(new URL('../src/components/CairoTerminalsCard.jsx', import.meta.url), 'utf8')
  const { cairoSurveyJoin, CAIRO_TERMINAL_SURVEY_LINES, TFC_SURVEY_TERMINALS } = await import('../src/data/cairoTerminals.js')
  const { CAIRO_TERMINAL_STATIONS } = await import('../src/data/cairoTerminalStations.js')
  const join = cairoSurveyJoin()
  assert.equal(join.stations, CAIRO_TERMINAL_STATIONS.length)
  assert.equal(join.counted, CAIRO_TERMINAL_SURVEY_LINES.length)
  assert.equal(join.uncounted, join.stations - join.counted)
  assert.equal(join.surveyed, TFC_SURVEY_TERMINALS)
  assert.ok(join.counted < join.surveyed, 'the survey has terminals that reached no printed station')
  assert.match(src, /join\.stations/)
  assert.match(src, /join\.counted/)
  assert.match(src, /join\.uncounted/)
  assert.match(src, /join\.surveyed/)
  assert.match(src, /مفيش عدد خطوط من المسح/)
  assert.match(src, /مش معناه إن مفيش خطوط/)
})

test('the coverage line is a count over the coverage file, never a typed number', async () => {
  const fs = await import('node:fs')
  const { cairoPrintedCoverage } = await import('../src/data/cairoTerminals.js')
  const { CAIRO_TERMINAL_COVERAGE, CAIRO_TERMINAL_COVERAGE_STATS } = await import('../src/data/cairoTerminalCoverage.js')
  const coverage = cairoPrintedCoverage()
  const recount = CAIRO_TERMINAL_COVERAGE.reduce((acc, entry) => { acc[entry.status] += 1; return acc }, { matched: 0, candidate: 0, unmatched: 0 })
  assert.equal(coverage.terminals, CAIRO_TERMINAL_COVERAGE.length)
  assert.equal(coverage.matched, recount.matched)
  assert.equal(coverage.candidate, recount.candidate)
  assert.equal(coverage.unmatched, recount.unmatched)
  // and the file's own stats agree with the recount, so a change on either side fails here
  assert.equal(CAIRO_TERMINAL_COVERAGE_STATS.matched, recount.matched)
  assert.equal(CAIRO_TERMINAL_COVERAGE_STATS.candidates, recount.candidate)
  assert.equal(CAIRO_TERMINAL_COVERAGE_STATS.unmatched, recount.unmatched)
  assert.equal(coverage.live, false, 'the coverage file says currentOperationConfirmed false')
  assert.equal(coverage.printedEndsWithNoTerminal, CAIRO_TERMINAL_COVERAGE_STATS.printedEndsWithNoTerminal)
  assert.ok(Number.isSafeInteger(coverage.printedEndsWithNoTerminal) && coverage.printedEndsWithNoTerminal > 0)

  const src = fs.readFileSync(new URL('../src/components/CairoTerminalsCard.jsx', import.meta.url), 'utf8')
  assert.match(src, /cairoPrintedCoverage\(\)/)
  assert.match(src, /data-testid="cairo-terminals-coverage"/)
  assert.match(src, /ومسح، مش لايف/)
  assert.match(src, /coverage\.printedEndsWithNoTerminal/)
  assert.match(src, /فالمطابق مش معناها إن الباقي مش موجود/)
  const coverageLine = src.slice(src.indexOf('cairo-terminals-coverage'), src.indexOf('cairo-terminal-row'))
  const withoutClasses = coverageLine.replace(/className="[^"]*"/g, '')
  assert.doesNotMatch(withoutClasses, /[0-9]{2,}/, 'the coverage line prints only values it read, never a typed count')
})

test('the card names both sources, says plainly it is surveyed data, and offers no availability', async () => {
  const fs = await import('node:fs')
  const src = fs.readFileSync(new URL('../src/components/CairoTerminalsCard.jsx', import.meta.url), 'utf8')
  const data = fs.readFileSync(new URL('../src/data/cairoTerminals.js', import.meta.url), 'utf8')
  assert.match(src, /TFC_ATTRIBUTION/)
  assert.match(src, /TFC_LICENCE/)
  assert.match(src, /TFC_FIELDWORK/)
  assert.match(src, /CTA_TERMINALS_PRINTED/)
  assert.match(src, /CTA_TERMINALS_SOURCE/)
  assert.match(src, /دي بيانات مسح، مش مباشرة/)
  assert.match(data, /CC BY 4\.0/)
  assert.match(data, /2019/)
  assert.match(data, /2025-10-20/)
  assert.doesNotMatch(src, /متاح دلوقتي|فاضي دلوقتي|التذاكر نفدت|مقعد متاح/)
  // Re-pinned 2026-12-20. This line forbade useEffect as a proxy for "the card never fetches availability". The card now
  // loads the transitData correction rows once on mount, which is not availability and not a poll. What the line
  // protects is that the card holds no timer and asks no service for live data, so it names those instead.
  assert.doesNotMatch(src, /setInterval/)
  // The only network call the card makes is the correction rows it reads once on mount. Nothing else is fetched.
  assert.deepEqual([...src.matchAll(/loadRefCollection\(|fetch\(|axios\./g)].map(m => m[0]), ['loadRefCollection('])
  const scopeLine = src.slice(src.indexOf('cairo-terminals-scope'), src.indexOf('cairo-terminals-coverage'))
  assert.doesNotMatch(scopeLine.replace(/className="[^"]*"/g, ''), /[0-9]{2,}/, 'the scope sentence prints only counts it read')
})
