// Countries whose own published table sets the times differently from the provider's computation.
//
// The rule (the user's decision, 9 ديسمبر 2026): a country with a published table wins over a more
// accurate astronomical computation. A person fasts and prays on the adhan of their own country, so
// being ten minutes ahead of that adhan is the error that matters, even when the arithmetic behind
// it is the better one. "More precise" is not "more correct" here.
//
// Every row carries the page it was read from and the day it was read. A row is never added without
// a published table, and no angle or minute is written from memory: each figure is either stated by
// the body or measured against its own published times for a named city and date, and that
// measurement is written down in `evidence`.
//
// kind:
//   'ihtiyat'  the body publishes the same astronomy plus precaution minutes on named prayers
//   'angles'   the body publishes a different Fajr or Isha angle
export const PRAYER_OVERRIDES = {
  YE: {
    kind: 'ihtiyat',
    body: 'الهيئة العامة للأوقاف والإرشاد',
    bodyPhrase: 'الهيئة العامة للأوقاف اليمنية',
    ihtiyat: { Dhuhr: 10, Maghrib: 10 },
    ishaAngle: 16,
    source: 'https://awqaf.ye/Home/payertimespage',
    readAt: '2026-12-09',
    evidence: 'صنعاء 16 نوفمبر 2026: الهيئة 11:57 ظهرًا · 5:40 مغربًا · 6:36 عشاء. الحساب الفلكي للمكان واليوم: زوال 11:47.97 · غروب 17:30.15 · عشاء 17° 18:40.38. الظهر والمغرب = الحساب + 10 دقائق مقصوصة، والعشاء على 16° (18:36.08).',
    note: 'الفجر والشروق والعصر عندهم أقدم بدقيقة أو أقل، فتُترك كما يجيب المزوّد.',
  },
  BN: {
    kind: 'angles',
    body: 'Kementerian Hal Ehwal Ugama (KHEU)',
    bodyPhrase: 'وزارة الشؤون الدينية ببروناي',
    fajrAngle: 20,
    ishaAngle: 18,
    source: 'https://www.mora.gov.bn/',
    readAt: '2026-12-09',
    evidence: 'بروناي-موارا 9 ديسمبر 2026: الوزارة 4:54 فجرًا · 12:13 ظهرًا · 3:35 عصرًا · 6:08 مغربًا · 7:22 عشاء. الحساب الفلكي للمكان واليوم: فجر 20° 04:53.96 · زوال 12:12.58 · غروب 18:07.93 · عشاء 18° 19:22.51. وأيام ديسمبر الـ31 كلها داخل دقيقة، وأقصى فرق 0.73 دقيقة.',
    note: 'الجدول منشور لبروناي-موارا، والوزارة بتزيد دقيقة لتوتونغ و3 لكوالا بيلايت، وحساب مكان المستخدم بيوصل لنفس الزيادة لوحده. الفجر والعشاء بينهم وبين الجدول أقل من دقيقة: الجدول بيقرّب، وإحنا بنقرّب لفوق عشان الدقيقة اللي على الشاشة تبقى بدأت فعلًا.',
  },
  TH: {
    kind: 'angles',
    body: 'สำนักจุฬาราชมนตรี (the Sheikhul Islam Office of Thailand)',
    bodyPhrase: 'مكتب المفتي العام لتايلاند',
    fajrAngle: 20,
    ishaAngle: 18,
    source: 'https://skthai.org/th/pages/28433',
    readAt: '2026-12-09',
    evidence: 'بانكوك (نونغ خايم) 13°42′ شمالًا · 100°20′ شرقًا، من ملف الوزارة نفسه: ديسمبر + يناير (62 يوم). الظهر والشروق والمغرب بيزيدوا +0.5 دقيقة على الحساب (تقريب لأعلى)، وبعد تثبيت الإزاحة الفجر 20° والعشاء 18° بيفضلوا داخل 1.2 دقيقة: أقصى فرق في 2026 = 1.13 (فجر 25 يناير) و0.89 (عشاء)، وفي 2027 = 1.15 و1.01.',
    note: 'الجدول مفيهوش سنة: تقويم شهري عام بنسختين (سنة عادية وكبيسة)، وبيطابق 2026 و2027 الاتنين داخل 0.6 دقيقة. الوزارة بتقرّب لأقرب دقيقة وإحنا بنقرّب لفوق عشان الدقيقة اللي على الشاشة تبقى بدأت فعلًا، فالفجر والعشاء ممكن يطلعوا دقيقة بعد جدولهم، ومش قبلهم أبدًا.',
  },
}

// Measured on 9 ديسمبر 2026 and deliberately left without a row: Kazakhstan.
//
// The body's own monthly table (https://www.muftyat.kz/kk/namaz_times/, Astana 9 ديسمبر 2026) puts Asr
// at 14:26 where the provider's Shafi computation puts it at 13:50: the Kazakh body counts Asr with
// the Hanafi shadow (twice the object's shadow). The rest of its row is not reproducible from angles
// either: the best fit over five published days leaves 3.3 minutes unexplained, and the same body's
// own prayer site (namaz.muftyat.kz) answers 06:03/08:05/12:06/13:50/16:07/18:03 for the same city
// and day, which is the plain provider computation, not the published table. Two official surfaces
// 36 minutes apart are a school difference, not an astronomy one, and this screen computes one
// method for all five prayers with no school setting (Ahmed's ruling, 5 ديسمبر 2026). A row here would
// be half a table, so the 36-minute Asr gap stays written down instead of guessed at.

// Checked on 9 ديسمبر 2026 and left without a row: Bahrain.
//
// The Sunni Waqf's own page (https://www.sunniwaqf.com/online/شؤون-المساجد/Prayertime) names the method
// the kingdom uses, «روزنامة الزبارة والبحرين» adopted in 1783, but publishes no times table on it: the
// approved times are delivered through the Islamiyat app, and the site's services page repeats the
// same page. With no published table there is nothing to measure a row against, so the provider keeps
// answering for Bahrain (Gulf Region, Fajr 19.5° and Isha 90 minutes) and the gap to the kingdom's own
// times stays unverified instead of guessed.

export const PRAYER_OVERRIDE_AR = {
  Fajr: 'الفجر', Sunrise: 'الشروق', Dhuhr: 'الظهر', Asr: 'العصر', Maghrib: 'المغرب', Isha: 'العشاء',
}
