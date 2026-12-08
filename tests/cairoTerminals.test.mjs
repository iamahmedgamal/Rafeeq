import test from 'node:test'
import assert from 'node:assert/strict'

// Covers the terminals card and its coverage line. The card reads only src/data/cairoTerminals.js
// and the bus lane's src/data/cairoTerminalCoverage.js; nothing here touches a carrier endpoint.
test('the terminals card names its source, its survey years and says plainly that it is not live', async () => {
  const fs = await import('node:fs')
  const src = fs.readFileSync(new URL('../src/components/CairoTerminalsCard.jsx', import.meta.url), 'utf8')
  const data = fs.readFileSync(new URL('../src/data/cairoTerminals.js', import.meta.url), 'utf8')
  assert.match(src, /Transport for Cairo/)
  assert.match(src, /TFC_FIELDWORK/)
  assert.match(src, /TFC_LICENCE/)
  assert.match(src, /دي بيانات مسح، مش مباشرة/)
  assert.match(data, /CC BY 4\.0/)
  assert.match(data, /2019/)
  assert.doesNotMatch(src, /متاح دلوقتي|فاضي دلوقتي|التذاكر نفدت|مقعد متاح/)
  assert.doesNotMatch(src, /setInterval|useEffect/)
  assert.match(data, /export const CAIRO_TERMINALS = \[/)
  const { CAIRO_TERMINALS } = await import('../src/data/cairoTerminals.js')
  assert.ok(CAIRO_TERMINALS.length > 0)
  const allowed = new Set(['name', 'lines', 'modes', 'sample', 'stops'])
  for (const terminal of CAIRO_TERMINALS) {
    for (const key of Object.keys(terminal)) assert.ok(allowed.has(key), `the survey row carries no availability field, found ${key}`)
  }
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

test('the card never presents the surveyed rows as the full list of terminals', async () => {
  const fs = await import('node:fs')
  const src = fs.readFileSync(new URL('../src/components/CairoTerminalsCard.jsx', import.meta.url), 'utf8')
  assert.doesNotMatch(src, /trEn\('كل المواقف', lang\)/, 'the button does not claim all the terminals')
  assert.match(src, /كل المواقف اللي في المسح/)
  assert.match(src, /data-testid="cairo-terminals-scope"/)
  assert.match(src, /CAIRO_TERMINALS\.length/, 'its own count is read from the data')
  assert.match(src, /coverage\.terminals/, 'and the document count comes from the coverage file')
  assert.match(src, /مش نفس القائمة/)
  const scopeLine = src.slice(src.indexOf('cairo-terminals-scope'), src.indexOf('cairo-terminal-row'))
  const withoutClasses = scopeLine.replace(/className="[^"]*"/g, '')
  assert.doesNotMatch(withoutClasses, /[0-9]{2,}/, 'the scope sentence prints only counts it read')
})
