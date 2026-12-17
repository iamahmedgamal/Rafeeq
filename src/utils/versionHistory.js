// A version history is read by a person. The raw ISO stamp and the raw document id say nothing at a glance, so the
// list shows a Cairo date and a short stable name, and keeps the identifier in a folded line for support.
const stamp = lang => new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn', {
  timeZone: 'Africa/Cairo', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true
})

export function versionWhen(iso, lang = 'ar') {
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return lang === 'en' ? 'Unknown date' : 'تاريخ غير معروف'
  return stamp(lang).format(new Date(t))
}

export function versionName(row, lang = 'ar') {
  const label = String(row?.label || '').trim()
  if (label) return label
  const id = String(row?.id || '').replace(/[^0-9a-zA-Z]/g, '')
  if (!id) return lang === 'en' ? 'Version with no ID' : 'إصدار بدون معرّف'
  return `${lang === 'en' ? 'Version' : 'إصدار'} ${id.slice(-6).toUpperCase()}`
}
