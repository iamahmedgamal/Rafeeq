// A row in the directory has to carry a name a person can read. Open Food Facts is a crowd-sourced dump: some of
// its rows are named with the barcode itself, a single letter, a date, or a dot. Those rows reached the directory,
// so a shopper searching «06/01/2025» would have found a product by that name.
//
// One definition, used by the import script and by the merge that feeds the screen, so a re-import cannot put them
// back and the screen cannot show a row the data no longer holds.
const HTML_TAG = /<[a-z!/][^>]*>/i
const DATE_ONLY = /^\s*\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4}\s*$/
const DATE_ANYWHERE = /\b\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4}\b/
const NUMBERISH = /^[\s\d.,%+\-()/]*$/
const LETTER = /[A-Za-z\u0600-\u06FF]/

// Why this name is not a product name, or null when it is usable.
export function productNameProblem(value) {
  const name = String(value ?? '').trim()
  if (!name) return 'empty'
  if (DATE_ONLY.test(name) || (DATE_ANYWHERE.test(name) && !LETTER.test(name))) return 'date'
  if (NUMBERISH.test(name)) return 'number-only'
  if ([...name].length < 2) return 'under-2-chars'
  if (HTML_TAG.test(name)) return 'html'
  return null
}

// A row with a real barcode but no usable name keeps its place in the directory under this label. The barcode is
// what a shopper scans; losing the row would mean the scan finds nothing at all, which is worse than finding a
// product we cannot name yet.
export const UNNAMED_PRODUCT = 'منتج غير مسمّى'

// The name the directory should print: the Arabic one when it is a name, otherwise the English one, otherwise
// nothing - and a row with nothing usable is dropped rather than shown unnamed.
export function pickProductName(row) {
  for (const value of [row?.name, row?.nameEn]) if (!productNameProblem(value)) return String(value).trim()
  return null
}

export function rowHasUsableName(row) {
  return pickProductName(row) !== null
}
