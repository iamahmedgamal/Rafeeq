// A version history is read by a person. The raw ISO stamp and the raw document id say nothing at a glance, so the
// list shows a Cairo date and a short stable name, and keeps the identifier in a folded line for support.
const stamp = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  timeZone: 'Africa/Cairo', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true
})

export function versionWhen(iso) {
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return 'تاريخ غير معروف'
  return stamp.format(new Date(t))
}

export function versionName(row) {
  const label = String(row?.label || '').trim()
  if (label) return label
  const id = String(row?.id || '').replace(/[^0-9a-zA-Z]/g, '')
  if (!id) return 'إصدار بدون معرّف'
  return `إصدار ${id.slice(-6).toUpperCase()}`
}
