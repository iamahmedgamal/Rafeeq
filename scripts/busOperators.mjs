// The bus operators this tree knows how to read, named once.
//
// This list is written here, not derived from a read. That is the point of it: it is the expectation a day is judged
// against. The completeness rule used to take its list from the days being judged, so a company absent from every day
// of the window was invisible and the window called itself complete (Ahmed, 20 Dec 2026). A company that is known and
// missing makes the day incomplete, even when the row count looks whole.
//
// `operator` is the name the rows carry; `nameAr` is what the screen prints; `key` is the fetcher's own source key.
export const KNOWN_BUS_OPERATORS = [
  { key: 'gobus', operator: 'Go Bus', nameAr: 'جو باص' },
  { key: 'superjet', operator: 'Super Jet (Arab Union for Land Transport)', nameAr: 'سوبر جيت' },
  { key: 'highjet', operator: 'High Jet', nameAr: 'هاي جيت' },
  { key: 'bluebus', operator: 'Blue Bus', nameAr: 'بلو باص' },
]

/** The operator names a bus day is expected to carry, in the order the list above gives them. */
export const expectedBusOperators = () => KNOWN_BUS_OPERATORS.map(o => o.operator)

/** The Arabic name the screen prints for an operator, or the operator's own name when it is not in the list. */
export const busOperatorAr = operator => (KNOWN_BUS_OPERATORS.find(o => o.operator === operator) || {}).nameAr || operator
