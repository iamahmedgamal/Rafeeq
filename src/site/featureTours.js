// Public, bilingual marketing copy. This module is also read by the edge and
// sitemap generator. Never import the app's data, user state or live timetables.
export const tours = [
  {
    slug: 'trains', section: 'transit',
    ar: ['القطارات', 'من محطة لمحطة', 'اختار محطتين وشوف تفاصيل الرحلة قبل ما تقرّر. راجع التوافر والحجز مع السكة الحديد.'],
    en: ['Trains', 'From station to station', 'Pick two stations and check the journey before you decide. Confirm seats and booking with the railway.'],
  },
  {
    slug: 'metro', section: 'transit',
    ar: ['المترو', 'هتبدّل فين؟', 'حدّد أول وآخر محطة وشوف مسار المترو ومحطات التبديل في طريقك.'],
    en: ['Metro', 'Where do you change?', 'Choose your first and last stops to see the metro route and where to change lines.'],
  },
  {
    slug: 'paperwork', section: 'services',
    ar: ['خلّص ورقك', 'حضّر ورقك قبل المشوار', 'دوّر على الإجراء اللي محتاجه وراجع الخطوات قبل ما تنزل. رفيق دليل مستقل، وأي إجراء رسمي بيتم مع الجهة المختصة.'],
    en: ['Paperwork', 'Get ready before you go', 'Find the paperwork you need and review the steps. Rafeeq is an independent guide. Official applications go through the relevant authority.'],
  },
  {
    slug: 'expenses', section: 'expenses',
    ar: ['مصروفاتك', 'يومك كلّفك كام؟', 'سجّل اللي صرفته واختار التصنيف، وراجع مصاريفك من غير ما تجمع الأرقام في آخر اليوم.'],
    en: ['Expenses', 'What did today cost?', 'Log a payment, choose its category and review your spending without adding it up at the end of the day.'],
  },
  {
    slug: 'prayer', section: 'worship',
    ar: ['صلاتك ومصحفك', 'كمّل من آخر صفحة', 'افتح المصحف وكمل قرايتك من العلامة. نزّل الصفحات على موبايلك عشان تقراها من غير نت.'],
    en: ['Prayer & Mushaf', 'Pick up where you left off', 'Return to a bookmark in the Mushaf. Download the pages on your phone to read offline.'],
  },
  {
    slug: 'products', section: 'products',
    ar: ['دليل المنتجات', 'بص على البدائل', 'امسح الباركود من التطبيق عشان تشوف بيانات المنتج والبدائل المتاحة في الدليل.'],
    en: ['Products', 'Explore alternatives', 'Scan a barcode in the app to check product information and see alternatives in the guide.'],
  },
]

export function tourFor(path) {
  const match = /^\/(?:en\/)?([a-z]+)\/?$/.exec(path)
  return match && tours.find(row => row.slug === match[1]) || null
}

export const tourPath = (tour, lang) => (lang === 'en' ? '/en/' : '/') + (tour?.slug || '')

export function tourMeta(tour, lang) {
  const [label, heading, description] = tour[lang]
  return { title: [label, heading, lang === 'en' ? 'Rafeeq' : 'رفيق'].join(' · '), description }
}

export function deviceKind(agent = '', touchPoints = 0) {
  if (/Android/i.test(agent)) return 'android'
  if (/iPhone|iPad|iPod/i.test(agent) || (/Macintosh/i.test(agent) && touchPoints > 1)) return 'ios'
  return 'desktop'
}
