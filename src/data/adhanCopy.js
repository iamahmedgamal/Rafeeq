// The adhan notification's two lines, in one place.
//
// The title is Ahmed's own phrase (8 December 2026: «حان الآن موعد أذان الفجر»), and the advice line under it is not
// new either: it was the body of this same notification in the tree at 037ec746 (adhanPlan.js:64, liveNotices.js:78,
// notificationPrefs.js:567), and it stayed in the dictionary at src/utils/worshipI18n.js:557 after the code stopped
// sending it. On 24 December 2026 the title was still right everywhere and the body had gone from all four places, so
// the phone showed a title with nothing under it. This constant is the line, and the dictionary entry is the same
// literal, so an English interface still translates it.
export const ADHAN_ADVICE = 'حافظ على صلاتك في وقتها — رفيق معاك في كل خطوة.'
