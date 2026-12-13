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
  ai: 'اسال رفيق مساعد ذكاء اصطناعي'
}
const normalize = text => catalogSearchKey(text).replace(/ة/g, 'ه')

// Only search the sections already granted by Admin. Never fetch user records to rank results.
export function findSections(tabs, query, recent = []) {
  const key = normalize(query)
  const words = key.split(' ')
  return tabs.map(([id, label]) => {
    const title = normalize(label)
    const index = normalize([id, label, aliases[id]].join(' '))
    const rank = recent.indexOf(id)
    const score = !key ? (rank < 0 ? 0 : recent.length - rank)
      : !words.every(word => index.includes(word)) ? -1
      : key === title || normalize(id) === key ? 4
      : title.startsWith(key) ? 3 : title.includes(key) ? 2 : 1
    return { id, label, score }
  }).filter(item => item.score >= 0).sort((a,b) => b.score - a.score)
}
