// What a user row shows as its name, and what it shows under it. A guest account has no name at all: printing its
// Firebase UID in the widest column turns every guest row into noise, so the row says زائر and a short tail that
// tells two guests apart. The whole UID stays in the file the row opens, which is where an admin looks for it.
const clean = value => {
  const text = String(value ?? '').trim()
  return text === 'null' || text === 'undefined' ? '' : text
}

export const guestTail = uid => clean(uid).slice(-6)

export const accountLabel = (row, lang='ar') => {
  const name = clean(row?.displayName)
  const email = clean(row?.email)
  if (name) return { name, sub: email }
  const username = clean(row?.username)
  if (clean(row?.provider) === 'anonymous') {
    const tail = guestTail(row?.uid)
    return lang==='en'?{name:'Guest',sub:tail?`Guest · ${tail}`:'Guest'}:{ name: 'زائر', sub: tail ? `زائر · ${tail}` : 'زائر' }
  }
  return { name: username || (lang==='en'?'No name':'بدون اسم'), sub: email }
}

// A platform or version cell prints a named state, never the word null the data happened to carry.
export const shownOr = (value, fallback = '—') => clean(value) || fallback
