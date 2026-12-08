// A live "services" doc is merged over the built-in row, but a selected wizard variant overrides the same
// fields afterwards. When staff edited a field on the live doc and the selected variant also defines that
// field, the variant text is still what the screen shows. This returns those fields so the screen can say so
// instead of silently showing text that a dashboard edit did not change.
export const VARIANT_FIELD_LABELS = { docs: 'الأوراق', steps: 'الخطوات', fees: 'الرسوم', online: 'طريقة التقديم أونلاين', note: 'الملاحظة', duration: 'المدة' }

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

export function maskedVariantFields(service, builtin, variant) {
  if (!service || !builtin || !variant) return []
  return Object.keys(VARIANT_FIELD_LABELS).filter(f => variant[f] != null && !same(service[f], builtin[f]))
}
