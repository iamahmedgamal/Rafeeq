// One matching rule for the app's search boxes (8 Dec, Ahmed). The query and the field are folded the same way and
// every word of the query has to appear in the field, in any order. A leading «ال» is dropped on both sides, so
// «محطة مترو» finds «محطة المترو». Digits and Latin letters stay words of their own, so «خط 2» and «L3» still
// match and nothing numeric is lost; Arabic-Indic digits fold to Latin so either keyboard finds the same line.

const fold = value => String(value ?? '')
  .toLowerCase()
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/[ؤئ]/g, 'ء')
  .replace(/[\u064B-\u0652\u0640]/g, '')
  .replace(/[\u0660-\u0669]/g, digit => String(digit.charCodeAt(0) - 0x0660))
  .replace(/[\u06F0-\u06F9]/g, digit => String(digit.charCodeAt(0) - 0x06F0))
  .replace(/[^\p{L}\p{N}]+/gu, ' ')
  .trim()

export const searchWords = value => fold(value)
  .split(' ')
  .filter(Boolean)
  .map(word => word.replace(/^ال(?=.{2,}$)/, ''))

export const wordsHit = (hay, query) => query.every(word => hay.some(field => field.includes(word)))

export const wordsMatch = (field, query) => {
  const wanted = searchWords(query)
  return !wanted.length || wordsHit(searchWords(field), wanted)
}
