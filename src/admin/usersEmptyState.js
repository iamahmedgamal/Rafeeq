// The users table printed «لا توجد بيانات بعد» for two different situations: no records at all, and a filter that
// matched none of the loaded page. The second one reads as «there are no users», which is how a filtered screen gets
// mistaken for an empty database. This copy names the filter, the page it ran on, and what to try next.
const nf = new Intl.NumberFormat('en-US')

export function usersEmptyCopy({ prov = 'all', seg = 'all', search = '', loaded = 0, total = null, lang = 'ar' } = {}) {
  const filtering = prov !== 'all' || seg !== 'all' || !!String(search || '').trim()
  if (!filtering) return null
  const count = n => (Number.isFinite(n) ? nf.format(Math.round(n)) : null)
  const loadedText = count(loaded)
  const totalText = Number.isFinite(total) ? (lang==='en'?` of ${count(total)}`:` من ${count(total)}`) : ''
  if (lang==='en') return { title:'No matching row in loaded', body:`Filter runs on ${loadedText} loaded rows${totalText}. Try Load 50 more or change the filter.` }
  if (lang==='en') return { title:'No matching row in loaded', body:`Filter runs on ${loadedText} loaded rows${totalText}. Try Load 50 more or change the filter.` }
  return {
    title: 'مفيش صف مطابق في المحمّل',
    body: `الفلتر شغال على ${loadedText} صف محمّل${totalText}. جرّب «حمّل 50 كمان» أو غيّر الفلتر.`
  }
}
