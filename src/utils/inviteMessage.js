// The invitation template lives in the dashboard and is typed by hand, so the
// token can arrive as {code}, { CODE } or not at all. A shared invitation must
// always carry the code: the substitution tolerates case and spacing, and if no
// code survives it the code is appended rather than dropped.
export function fillInviteCode(template, code) {
  const text = String(template ?? '')
  const ref = String(code ?? '').trim()
  const token = /\{\s*code\s*\}/gi
  if (!ref) return text.replace(token, '').replace(/\s{2,}/g, ' ').trim()
  const filled = text.replace(token, ref)
  if (filled.includes(ref)) return filled
  return (filled.trimEnd() + ' ' + ref).trim()
}
