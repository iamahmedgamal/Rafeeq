// How many schools the server holds is a fact only a successful read can state. Before the read, and after a failed
// one, the line says which of those it is instead of a number - a zero here would read as "the server has no schools".
// The server total and the number of rows loaded on this page are two different facts and are named separately, so a
// paged list of 100 never reads as the whole catalog. 2026-12-09: when the server total was not read the line used to
// just drop it, which read as "the loaded page is the catalog"; it now says the server total was not read.
export function schoolCatalogCountText({ state, loaded, more, total, lang = 'ar' }) {
  if (lang === 'en') {
    const serverTotal = Number.isFinite(total) ? `${total} schools on the server` : ''
    if (state === 'ready') {
      const page = `${loaded} loaded${more ? ' · another batch available' : ''}`
      return serverTotal ? `${serverTotal} · ${page}` : `${loaded} cloud schools loaded${more ? ' · another batch available' : ''} · server count not read`
    }
    if (state === 'error') return 'Reading cloud schools failed, so there is no count'
    if (state === 'loading') return 'Reading cloud schools…'
    return 'Cloud school count not read yet'
  }
  const serverTotal = Number.isFinite(total) ? `${total} مدرسة على الخادم` : ''
  if (state === 'ready') {
    const page = `${loaded} محمّلة${more ? ' · فيه دفعة تانية' : ''}`
    return serverTotal ? `${serverTotal} · ${page}` : `${loaded} مدرسة سحابية محمّلة${more ? ' · فيه دفعة تانية' : ''} · عدد الخادم مش مقروء`
  }
  if (state === 'error') return 'فشلت قراءة المدارس السحابية، فمفيش عدد'
  if (state === 'loading') return 'جاري قراءة المدارس السحابية…'
  return 'لسه ما اتقرأش عدد المدارس السحابية'
}
