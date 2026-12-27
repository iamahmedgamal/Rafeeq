// The offices directory used to arrive only inside the app bundle: 4444 rows, 2.24 MB, changed only by shipping a
// new app. It is now one document per office in Firestore, and this module holds the decisions that can be made
// without a database: how a slice is named, what the counts mean, and what a read that has not happened yet says.
//
// The bundle is not replaced, it is demoted. The app works offline, so a failed cloud read shows the bundled
// directory and says so, instead of showing nothing and calling it a day.

// One page of a slice. The largest natural slice (category + governorate) is 477 rows, so a page covers it; the
// "all governorates" view of a big category pages through instead of loading everything at once.
export const OFFICE_PAGE_LIMIT = 300
export const OFFICE_SOURCE_TIMEOUT_MS = 12000

// The filters a slice read uses. Equality filters only, on purpose: two equality fields are served by the
// single-field indexes Firestore builds by default, so this needs no composite index deployed to work.
// The second filter is the governorate, not the source's group column: 58 of that column's 107 values are not
// governorates (electricity companies, tax districts, offices abroad), so filtering on it split a governorate across
// a dozen keys and a slice of القاهرة missed every row filed under «شركة جنوب القاهرة لتوزيع الكهرباء».
export function officeSliceFilters({ cat, governorate, group } = {}) {
  const filters = []
  if (typeof cat === 'string' && cat) filters.push({ field: 'cat', value: cat })
  const gov = typeof governorate === 'string' && governorate ? governorate : (typeof group === 'string' && group ? group : '')
  if (gov) filters.push({ field: 'governorate', value: gov })
  return filters
}

// Rows arrive a page at a time and a later page must not duplicate an earlier one.
export function mergeOfficeRows(...pages) {
  const byId = new Map()
  for (const page of pages) {
    if (!Array.isArray(page)) continue
    for (const row of page) {
      if (!row || typeof row.id !== 'string' || !row.id) continue
      byId.set(row.id, row)
    }
  }
  return [...byId.values()]
}

// What the screen says about what it is showing. Three separate facts, never merged into one number: how many rows
// are loaded for this slice, how many the server holds in total, and whether a search is narrowing a slice rather
// than the whole directory.
export function officeSliceText({ state, loaded, total, searching, more, bundle }) {
  if (state === 'idle') return 'لسه ما اتقرأش دليل المكاتب'
  if (state === 'loading') return 'جاري قراءة دليل المكاتب…'
  if (state === 'failed') return 'فشلت قراءة دليل المكاتب من الخادم، والمعروض من النسخة المدمجة في التطبيق'
  if (state === 'empty') return 'دليل المكاتب على الخادم لسه ما اتعبّاش، والمعروض من النسخة المدمجة في التطبيق'
  const source = bundle ? 'المعروض من النسخة المدمجة' : 'المعروض من الخادم'
  const slice = `${loaded} مكتب في الدفعة دي${more ? ' · فيه دفعة تانية' : ''}`
  const server = Number.isFinite(total) ? `إجمالي المكاتب على السيرفر: ${total}` : ''
  const search = searching ? ' · البحث في الشريحة المحمّلة بس' : ''
  return [source, server, slice].filter(Boolean).join(' · ') + search
}
