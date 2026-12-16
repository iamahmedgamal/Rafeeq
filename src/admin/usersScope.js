import { adminText } from './adminI18n.js'
// A figure counted in the browser covers the records this browser loaded, not the collection. Naming that boundary is
// the difference between a sample and a false total: the overview printed a 50-row count under a sentence that said it
// was counted over every record since launch, and the cap that was meant to warn («وصلنا لحد 1000 سجل») could never
// fire once the page became 50 rows. So the screen asks this helper what it is actually holding.
export function usersScope(loaded, total) {
  const have = Number.isFinite(loaded) && loaded >= 0 ? Math.round(loaded) : 0
  const all = Number.isFinite(total) && total >= 0 ? Math.round(total) : null
  const complete = all != null && have >= all
  return {
    have,
    all,
    complete,
    // «50 سجل محمّل من أصل 426» / «50 سجل محمّل، والإجمالي مش متاح» / «كل 426 سجل»
    label: complete
      ? `كل ${have} سجل`
      : all == null
        ? `${have} سجل محمّل، والإجمالي مش متاح`
        : `${have} سجل محمّل من أصل ${all}`
  }
}

// The sentence under a number counted in the browser. Complete: it is the whole set and the copy says so. Partial: it
// is the loaded page, said in one clause, and the caller can add where the whole number lives.
export function scopeFoot(scope, whole, partialTail = '', lang = 'ar') {
  if (scope.complete) return whole
  const label = scope.all == null
    ? adminText(lang, '{have} سجل محمّل، والإجمالي مش متاح', { have: scope.have })
    : adminText(lang, '{have} سجل محمّل من أصل {all}', { have: scope.have, all: scope.all })
  return adminText(lang, 'على {label} بس', { label }) + (partialTail ? ' · ' + partialTail : '')
}
