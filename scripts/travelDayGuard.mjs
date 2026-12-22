// The two things that must be true of a default travel day, for buses and for trains alike.
//
// 21 Dec 2026: the scalar pair and the set header named two different days and nothing compared them.
// 22 Dec 2026: the bus scalar got both guards and the train scalar got none - `check-transport-snapshot.mjs` did not
// mention travelDateTrains anywhere, so an index that held today and named tomorrow for trains passed the check green.
// That is the same shape as the defect that lost 21-22 December, so the guards live here once and run for both kinds.
export function travelDayProblems({ heldBusDays = [], defaultBusDay = '', heldTrainDays = [], defaultTrainDay = '', today = '' } = {}) {
  const problems = []
  const kinds = [
    ['buses', heldBusDays, defaultBusDay, 'travelDateBuses'],
    ['trains', heldTrainDays, defaultTrainDay, 'travelDateTrains']
  ]
  for (const [kind, held, def, field] of kinds) {
    const days = [...held]
    if (!def || !days.length) continue
    if (!days.includes(def)) {
      problems.push(`${kind}: ${field} is ${def}, a day the index does not hold (${days.sort().join(', ')})`)
      continue
    }
    if (today && days.includes(today) && def !== today) {
      problems.push(`${kind}: the index holds today (${today}) and ${field} is ${def}, so the section opens on a day the person is not standing in`)
    }
  }
  return problems
}
