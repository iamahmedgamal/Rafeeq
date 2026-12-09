// How many schools the server holds is a fact only a successful read can state. Before the read, and after a failed
// one, the line says which of those it is instead of a number - a zero here would read as "the server has no schools".
export function schoolCatalogCountText({ state, loaded, more }) {
  if (state === 'ready') return `${loaded} مدرسة سحابية محمّلة${more ? ' · فيه دفعة تانية' : ''}`
  if (state === 'error') return 'فشلت قراءة المدارس السحابية، فمفيش عدد'
  if (state === 'loading') return 'جاري قراءة المدارس السحابية…'
  return 'لسه ما اتقرأش عدد المدارس السحابية'
}
