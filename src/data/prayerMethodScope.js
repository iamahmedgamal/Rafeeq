// Which calculation methods a country may use, and which of them is its default.
//
// Where every row comes from: https://api.aladhan.com/v1/methods (read 9 ديسمبر 2026) names the
// issuing authority and the angles of each method id, and https://aladhan.com/calculation-methods
// says a method belongs to the place of the authority that issues it. So a method is listed for a
// country only when its published scope names that country. A country whose own body is not in the
// provider's list gets the two worldwide methods and nothing else: no neighbouring country's
// authority is ever offered or printed as if it were that country's method.
//
// This replaced a table where the method of every country was whatever the provider answered for
// its coordinates: 154 of 250 rows carried another country's authority (Australia on Indonesia's
// ministry, Germany on France's union, Senegal on Morocco, Oman on Dubai's experimental method).
// Those numbers were reproducible but they were not a published fact about the country.
export const METHOD_SCOPE = {
  0:  { countries: ['IR'], angles: 'فجر 16° · عشاء 14°' },
  1:  { countries: ['PK'], angles: 'فجر 18° · عشاء 18°' },
  2:  { countries: ['US', 'CA', 'MX'], angles: 'فجر 15° · عشاء 15°' },
  3:  { worldwide: true, angles: 'فجر 18° · عشاء 17°' },
  4:  { countries: ['SA'], angles: 'فجر 18.5° · عشاء 90 دقيقة' },
  5:  { countries: ['EG'], angles: 'فجر 19.5° · عشاء 17.5°' },
  7:  { countries: ['IR'], angles: 'فجر 17.7° · عشاء 14°' },
  8:  { countries: ['AE', 'BH', 'KW', 'OM', 'QA', 'SA'], angles: 'فجر 19.5° · عشاء 90 دقيقة' },
  9:  { countries: ['KW'], angles: 'فجر 18° · عشاء 17.5°' },
  10: { countries: ['QA'], angles: 'فجر 18° · عشاء 90 دقيقة' },
  11: { countries: ['SG'], angles: 'فجر 20° · عشاء 18°' },
  12: { countries: ['FR'], angles: 'فجر 12° · عشاء 12°' },
  13: { countries: ['TR'], angles: 'فجر 18° · عشاء 17°' },
  14: { countries: ['RU'], angles: 'فجر 16° · عشاء 15°' },
  15: { worldwide: true, angles: 'حسب الرؤية الشرعية' },
  16: { countries: ['AE'], angles: 'فجر 18.2° · عشاء 18.2°', experimental: true },
  17: { countries: ['MY'], angles: 'فجر 20° · عشاء 18°' },
  18: { countries: ['TN'], angles: 'فجر 18° · عشاء 18°' },
  19: { countries: ['DZ'], angles: 'فجر 18° · عشاء 17°' },
  20: { countries: ['ID'], angles: 'فجر 20° · عشاء 18°' },
  21: { countries: ['MA'], angles: 'فجر 19° · عشاء 17°' },
  22: { countries: ['PT'], angles: 'فجر 18° · مغرب 3 دقائق · عشاء 77 دقيقة' },
  23: { countries: ['JO'], angles: 'فجر 18° · مغرب 5 دقائق · عشاء 18°' },
}

const METHOD_IDS = Object.keys(METHOD_SCOPE).map(Number)
// The two methods that publish themselves as worldwide are the only fallback. MWL is the default
// because it is the one every provider and every printed table agrees on for a place with no body.
const WORLDWIDE_FALLBACK = [3, 15]
const FALLBACK_METHOD = 3

export const methodScope = id => METHOD_SCOPE[Number(id)] || null

// True when a published body names this country for this method: its own authority, or a regional
// one whose scope covers it. A worldwide method is never "published for" a country, so a country
// with no body of its own reads as a default instead of as a fact about the country.
export function isPublishedForCountry(code, id) {
  const scope = methodScope(id)
  return Boolean(code && scope && Array.isArray(scope.countries) && scope.countries.includes(code))
}

// The methods the screen may offer for a country: its own body, then any regional body that covers
// it, then the worldwide methods. Never another country's authority.
export function methodsForCountry(code) {
  const own = METHOD_IDS.filter(id => METHOD_SCOPE[id].countries?.includes(code))
  return [...own, ...WORLDWIDE_FALLBACK.filter(id => !own.includes(id))]
}

// The default: the country's own single-country authority first (Saudi Arabia is Umm al-Qura, not
// the Gulf Region method), then a regional body, then the worldwide fallback. An experimental
// method is never a default; it stays available in the picker.
export function defaultMethodForCountry(code) {
  const own = methodsForCountry(code).filter(id => METHOD_SCOPE[id].countries?.includes(code))
  const single = own.find(id => METHOD_SCOPE[id].countries.length === 1 && !METHOD_SCOPE[id].experimental)
  const regional = own.find(id => !METHOD_SCOPE[id].experimental)
  return single ?? regional ?? FALLBACK_METHOD
}
