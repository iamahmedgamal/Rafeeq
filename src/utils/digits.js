// Stored text is typed by hand - in a data file or in the dashboard - and a
// typist's Arabic-Indic digits must not reach the screen: the app shows Latin
// digits everywhere except the Quran. This is the single place that decides
// digit shape for display. Conversion happens at display/load time only;
// generated data files keep whatever digits their source carried.
const ARABIC = '٠١٢٣٤٥٦٧٨٩'
const PERSIAN = '۰۱۲۳۴۵۶۷۸۹'
export const latinDigits = value => String(value ?? '')
  .replace(/[٠-٩۰-۹]/g, digit => {
    const i = ARABIC.indexOf(digit)
    return String(i >= 0 ? i : PERSIAN.indexOf(digit))
  })
  // The Arabic decimal separator and percent sign travel with those digits:
  // «٤٫٧» and «٥٦٪» must not become a Latin number wearing Arabic punctuation.
  .replace(/٫/g, '.')
  .replace(/٬/g, ',')
  .replace(/٪/g, '%')

// The one exception to the Latin rule: an ayah-end marker inside the Quran
// text itself keeps Arabic-Indic digits, as printed in the Mushaf. Chrome
// around the text — «آية 152», page numbers, citations — stays Latin; only
// the marker embedded in the text run uses this. Never run latinDigits over
// Quran text or its markers.
export const ayahNumber = value => String(value ?? '').replace(/[0-9]/g, digit => ARABIC[Number(digit)])

// Keys whose value is an identifier or a link, never display text: converting
// digits there could break the thing it points at.
const NON_DISPLAY_KEYS = new Set([
  'id', 'gtin', 'barcode', 'url', 'link', 'href', 'image', 'imageUrl',
  'logo', 'email', 'sourceUrl', 'issuerUrl', 'issuerDirectoryUrl',
])

// A whole data row (service, product, office, school) with every display
// string normalised. Returns new objects; the source row is never mutated,
// so admin seeding/editor paths that read the same module stay untouched.
export const latinDigitsDeep = (value, key) => {
  if (typeof value === 'string') {
    if (NON_DISPLAY_KEYS.has(key) || /^https?:\/\//i.test(value)) return value
    return latinDigits(value)
  }
  if (Array.isArray(value)) return value.map(item => latinDigitsDeep(item, key))
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, latinDigitsDeep(v, k)]),
    )
  }
  return value
}
