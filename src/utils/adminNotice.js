// What the dashboard is allowed to tell the owner after it saved something.
//
// Two rules, both about a screen that says "done" when part of the work did not happen:
//
// 1. Activating a payment, refunding it or undoing the refund also moves the family's Pro expiry, and that
//    second step runs after the request itself is committed (api/promo.js answers `familySynced`). When it
//    fails the owner is told the truth on the same line instead of reading a clean success and finding out
//    from a family member later.
// 2. The server answers in Arabic; the browser does not. A failure line is the server's own sentence when
//    it has one, and the screen's Arabic fallback otherwise, so "Failed to fetch" never reaches the owner.

const ARABIC = /[\u0600-\u06FF]/

export const FAMILY_SYNC_FAILED = 'الطلب اتحفظ، لكن مزامنة أفراد الأسرة ما كملتش — افتح ملف المستخدم وراجع أفراد أسرته ومدّهم بالمدة الصح.'

export function familySyncNotice(familySynced) {
  return familySynced === false ? ' ' + FAMILY_SYNC_FAILED : ''
}

export function serverFailureLine(error, fallback) {
  const text = typeof error?.message === 'string' ? error.message.trim() : ''
  return text && ARABIC.test(text) ? text : fallback
}
