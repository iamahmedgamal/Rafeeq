// Countries whose own published table sets the times differently from the provider's computation.
//
// The rule (the user's decision, 09/12/2026): a country with a published table wins over a more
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
    evidence: 'صنعاء 16/11/2026: الهيئة 11:57 ظهرًا · 5:40 مغربًا · 6:36 عشاء. الحساب الفلكي للمكان واليوم: زوال 11:47.97 · غروب 17:30.15 · عشاء 17° 18:40.38. الظهر والمغرب = الحساب + 10 دقائق مقصوصة، والعشاء على 16° (18:36.08).',
    note: 'الفجر والشروق والعصر عندهم أقدم بدقيقة أو أقل، فتُترك كما يجيب المزوّد.',
  },
}

export const PRAYER_OVERRIDE_AR = {
  Fajr: 'الفجر', Sunrise: 'الشروق', Dhuhr: 'الظهر', Asr: 'العصر', Maghrib: 'المغرب', Isha: 'العشاء',
}
