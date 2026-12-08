export const OVERVIEW_FAMILIES=[
 {id:'users',label:'المسجلين من الإطلاق',sources:['users'],cost:'كل سجلات المسجلين من الإطلاق (حتى 1000)، بدون ملفات المجتمع أو Auth.'},
 {id:'profilesPayments',label:'عينة Pro والمدفوعات',sources:['profiles','payments'],cost:'حتى 1000 ملف مجتمع + 200 طلب دفع. ليست كل المدفوعات أو استحقاقات مؤكدة.'},
 {id:'ai',label:'عينة المساعد',sources:['ai'],cost:'حتى 100 سجل استخدام، بدون فتح محادثات أو تدقيق جديد.'},
 {id:'counts',label:'العدادات الإجمالية',sources:['eventsTotal','installs','usersTotal','tokens','userCounts'],cost:'4 استعلامات عدّ بحد الصلاحيات. النتيجة رقم واحد لكن العمل المفوتر قد يمسح سجلات كثيرة، ليست قراءة مجانية أو محدودة بعدد النتائج.'},
 {id:'events',label:'عينة الأحداث',sources:[],cost:'حتى 5000 حدث من آخر 90 يوم. ليست عدد أشخاص فريدين ولا كل التاريخ.'},
 {id:'queues',label:'عدادات قوائم المراجعة',sources:[],cost:'حتى 4 استعلامات عدّ حسب التبويبات المسموحة. تكلفة المسح غير محدودة بحجم الرقم الراجع.'},
 {id:'auth',label:'طرق الدخول من Auth',sources:[],cost:'قد يقرأ حتى 20000 حساب Auth على صفحات من 500 حساب ويعدّ طلبات الحذف. قراءة مكلفة مستقلة، ليست عينة التطبيق.'},
 {id:'release',label:'مرجع Android والتنزيلات',sources:[],cost:'طلب مرجع النشر المتحقق + طلب أحدث إصدار GitHub. لا يقرأ مستخدمين أو أحداثاً.'}
]
export function overviewFamily(id){return OVERVIEW_FAMILIES.find(row=>row.id===id)||null}
