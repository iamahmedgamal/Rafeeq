// The referral ledger names two accounts per row. When a profile is not in the loaded sample the cell used to print a
// truncated Firebase UID as if it were a name. Now the cell names the state and keeps a short tail, so two rows still
// differ; the whole uid stays one click away in user 360.
const clean = value => {
  const text = String(value ?? '').trim()
  return text === 'null' || text === 'undefined' ? '' : text
}

export const ledgerAccountLabel = (profile, uid) => {
  const name = clean(profile?.displayName)
  if (name) return { name, sub: '', unknown: false }
  const username = clean(profile?.username)
  if (username) return { name: '@' + username, sub: '', unknown: false }
  const tail = clean(uid).slice(-6)
  return { name: 'حساب مش في العينة', sub: tail ? '…' + tail : '', unknown: true }
}
