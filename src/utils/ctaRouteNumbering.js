// Two Cairo governorate documents print the public-transport lines, and they do not print the same numbers.
//
// The route document (bus.pdf) is the one every published row cites: its 239 printed rows carry 214 distinct
// numbers, and all 68 numbers the app publishes are among them. The tariff document (al_nakl_al3am.pdf, updated
// 12 March 2026) prints a fare column for 138 distinct numbers, and not one of the app's 68 is among those.
// Matched by corridor rather than by number, only one published line lands on a tariff line (910 on 912), which
// is a different line, not a different edition of the same one.
//
// So a published line cannot take a fare from the tariff document, and this reports the case that would let it:
// a row shown to a rider carrying a number the route document does not print. The numbers are read here, once,
// and the counts the screens depend on are asserted in tests/ctaRouteNumbering.test.mjs.

const digits = value => {
  const found = String(value ?? '').match(/\d+/)
  return found ? Number(found[0]) : null
}

export function ctaNumberingProblems(routes, printedRoutes) {
  const printed = new Set((Array.isArray(printedRoutes) ? printedRoutes : []).map(row => digits(row?.no)).filter(n => n !== null))
  const problems = []
  for (const route of Array.isArray(routes) ? routes : []) {
    const id = String(route?.id || route?.no || '')
    const number = digits(route?.no)
    if (number === null) {
      problems.push({ id, kind: 'no-number' })
      continue
    }
    if (!printed.has(number)) problems.push({ id, kind: 'number-not-printed', number })
  }
  return problems
}

// How much of what the app publishes the tariff document can price. Zero today, and the day it stops being zero
// the lines below are the ones a fare can be attached to.
export function tariffCoverage(routes, tariffLines) {
  const tariff = new Set((Array.isArray(tariffLines) ? tariffLines : []).map(row => digits(row?.lineNo)).filter(n => n !== null))
  const numbers = []
  for (const route of Array.isArray(routes) ? routes : []) {
    const number = digits(route?.no)
    if (number !== null && tariff.has(number) && !numbers.includes(number)) numbers.push(number)
  }
  return { published: (Array.isArray(routes) ? routes : []).length, inTariff: numbers.length, numbers }
}
