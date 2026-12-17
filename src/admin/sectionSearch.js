import { catalogSearchKey } from '../utils/catalogBrowse.js'

const aliases = {
  tickets: 'الشكاوى تذاكر الدعم مساعدة support complaints',
  promos: 'اشتراك الدفع برو كود خصم تحويل انستاباي بايبال instapay paypal billing pro payments',
  releases: 'نسخة نسخ تحديث تنزيل اصدار رفع apk play build version',
  users: 'مستخدم عميل العملاء حسابات مشتركين accounts',
  msgs: 'تنبيه تنبيهات رسالة رسائل اشعار push notifications',
  staff: 'ادمن مشرف ادوار roles admin',
  transit: 'قطارات قطار اتوبيس مترو محطات trains metro',
  health: 'سجل حالة ربط تكاملات logs integrations',
  schools: 'مدرسة مدارس تعليم',
  community: 'اسال مجرب بلاغات منشورات',
  website: 'ويب سايت موقع landing',
  automation: 'جدولة مهام تلقائية',
  services: 'اوراق ورقك مستندات اجراءات',
  ai: 'اسال رفيق مساعد ذكاء اصطناعي',
  home: 'نظره عامه الرئيسية ملخص overview dashboard',
  suggestions: 'اقتراحات افكار',
  deletions: 'حذف حساب الغاء الحساب delete account',
  referrals: 'دعوات احاله روابط دعوه referrals invite',
  notifs: 'قوالب رسائل نصوص تنبيه templates',
  prices: 'اسعار رسوم تعريفه fees prices',
  cairoBusFares: 'اجره اتوبيس نقل عام تذكره bus fare',
  brands: 'مقاطعه منتجات مقاطعه boycott brands',
  products: 'منتج سلع كتالوج products catalog',
  rewards: 'مكافات نقاط متجر rewards points',
  radar: 'مراجعه بيانات رادار radar review',
  data: 'دليل بيانات استيراد directory import',
  family: 'خزنه تنبيهات عائله vault family',
  appContent: 'محتوى التطبيق نصوص صفحات content',
  siteContent: 'محتوى الموقع صفحات الموقع',
  cards: 'بطاقات يوميه كروت cards',
  prayerCard: 'خلفيه كارت الصلاه صوره prayer background',
  profileAssets: 'بروفايل صور ملفات profile assets',
  social: 'صور مشاركه سوشيال share social',
  audio: 'اذان نغمات صوت audio adhan',
  live: 'تحكم عن بعد ريموت remote live',
  set: 'اعدادات عامه ضبط settings general',
  packs: 'باكدجات حزم بيانات packs bundles',
  hijri: 'تقويم هجري رمضان عيد hijri calendar',
  export: 'تصدير عملاء csv export',
  entitlements: 'باقات حدود اشتراك plans limits',
  guide: 'دليل استخدام مساعده شرح guide help'
}
// One normalization and one synonym table for both section searches: the sidebar filter and Ctrl-K.
// They used to disagree - the sidebar matched the label only, Ctrl-K also matched synonyms and folded
// ة to ه - so «تذاكر» found support in one and nothing in the other.
export const normalizeSectionSearch = text => catalogSearchKey(text).replace(/ة/g, 'ه')
const normalize = normalizeSectionSearch
const indexOf = (id, label) => normalize([id, label, aliases[id]].filter(Boolean).join(' '))
// Every word must land somewhere in id + label + synonyms, in either search box.
export function sectionMatches(id, label, query) {
  const key = normalize(query)
  if (!key) return true
  const index = indexOf(id, label)
  return key.split(' ').every(word => index.includes(word))
}

// Only search the sections already granted by Admin. Never fetch user records to rank results.
export function findSections(tabs, query, recent = []) {
  const key = normalize(query)
  const words = key.split(' ')
  return tabs.map(([id, label, group]) => {
    const title = normalize(label)
    const index = indexOf(id, label)
    const rank = recent.indexOf(id)
    const score = !key ? (rank < 0 ? 0 : recent.length - rank)
      : !words.every(word => index.includes(word)) ? -1
      : key === title || normalize(id) === key ? 4
      : title.startsWith(key) ? 3 : title.includes(key) ? 2 : 1
    return { id, label, group: group || '', score }
  }).filter(item => item.score >= 0).sort((a,b) => b.score - a.score)
}
