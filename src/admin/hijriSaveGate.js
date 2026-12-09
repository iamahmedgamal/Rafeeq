// Saving a month carries the store's revision so two admins cannot overwrite each other. When that revision was not
// read, the screen already says saving is blocked - this keeps the button from contradicting it by staying enabled and
// letting the server refuse the write instead.
export const REVISION_UNREAD = 'رقم نسخة الشهور مش مقروء من الخادم، فالحفظ موقوف لحد ما يتقرأ.'
export const START_INVALID = 'أول يوم لازم يكون تاريخ صحيح بصيغة يوم/شهر/سنة.'

export function saveBlockedReason(revision, startIso) {
  if (!revision) return REVISION_UNREAD
  if (!startIso) return START_INVALID
  return ''
}
