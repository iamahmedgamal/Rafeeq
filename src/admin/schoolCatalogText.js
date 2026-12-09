// How many schools the server holds is a fact only a successful read can state. Before the read, and after a failed
// one, the line says which of those it is instead of a number - a zero here would read as "the server has no schools".
// The server total and the number of rows loaded on this page are two different facts and are named separately, so a
// paged list of 100 never reads as the whole catalog. 2026-12-09: when the server total was not read the line used to
// just drop it, which read as "the loaded page is the catalog"; it now says the server total was not read.
export function schoolCatalogCountText({ state, loaded, more, total }) {
  const serverTotal = Number.isFinite(total) ? `${total} مدرسة على الخادم` : ''
  if (state === 'ready') {
    const page = `${loaded} محمّلة${more ? ' · فيه دفعة تانية' : ''}`
    return serverTotal ? `${serverTotal} · ${page}` : `${loaded} مدرسة سحابية محمّلة${more ? ' · فيه دفعة تانية' : ''} · عدد الخادم مش مقروء`
  }
  if (state === 'error') return 'فشلت قراءة المدارس السحابية، فمفيش عدد'
  if (state === 'loading') return 'جاري قراءة المدارس السحابية…'
  return 'لسه ما اتقرأش عدد المدارس السحابية'
}
