// The confirmation a press on «ضيف لمشاويري» owes the reader. The button label flips to «شيل من مشاويري ✓», but
// on a phone the button sits under the thumb and the flip is easy to miss, so the same change is said once, out
// loud for a screen reader, and fades on its own. One text function so the added and removed wording cannot drift.
export const TRIP_TOAST_MS = 2400
export function tripToastText(added, name) {
  const label = String(name || '').trim()
  const named = label ? ` «${label}»` : ''
  return added ? `اتضافت${named} لمشاويري` : `اتشالت${named} من مشاويري`
}
