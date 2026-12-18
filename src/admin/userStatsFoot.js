// Footnotes under the users screen's counters. A foot may state the total only when the total was actually read. The
// unread case used to render «من — إجمالي»: a bare dash inside a sentence, which reads as a total that is nothing
// rather than as a number nobody fetched.
export function totalFoot(known, total, fmt, lang='ar') {
  if(lang==='en')return known?`of ${fmt(total)} total`:'Total records not available'
  return known ? `من ${fmt(total)} إجمالي` : 'إجمالي السجلات مش متاح'
}

// A share of nothing is not zero percent. With no rows loaded the denominator does not exist, so the foot says that
// instead of a ratio it cannot compute.
export function loadedShareFoot(loaded, part, fmt, lang='ar') {
  if(lang==='en')return !loaded?'No loaded records':`${fmt(Math.round((part / loaded) * 100))}% of loaded`
  if (!loaded) return 'مفيش سجلات محمّلة'
  return `\u2066${fmt(Math.round((part / loaded) * 100))}%\u2069 من المحمّل`
}
