// Saving a month carries the store's revision so two admins cannot overwrite each other. When that revision was not
// read, the screen already says saving is blocked - this keeps the button from contradicting it by staying enabled and
// letting the server refuse the write instead.
export const REVISION_UNREAD = 'رقم نسخة الشهور مش مقروء من الخادم، فالحفظ موقوف لحد ما يتقرأ.'
export const START_INVALID = 'أول يوم لازم يكون تاريخ صحيح بصيغة يوم/شهر/سنة.'

// 2026-12-10: a store nobody has written yet answers revision=null, and the server accepts that first write (it
// sends the «document must not exist» precondition). Treating that null as «unread» locked the first month out of
// the form for good. «The document does not exist yet» is not an unread revision: it is the one state where a null
// revision is the correct base to send, so the caller passes firstWrite when the server said exactly that.
export function saveBlockedReason(revision, startIso, firstWrite = false) {
  if (!revision && !firstWrite) return REVISION_UNREAD
  if (!startIso) return START_INVALID
  return ''
}
