export const OVERVIEW_FAMILIES=[
 {id:'users',label:'المسجلين من الإطلاق',sources:['users'],cost:'صفحة 50 سجل من المسجلين من الإطلاق، و«حمّل 50 كمان» بيكمّل. بدون ملفات المجتمع أو Auth.'},
 {id:'profilesPayments',label:'عينة Pro والمدفوعات',sources:['profiles','payments'],cost:'صفحة 50 ملف مجتمع + 50 طلب دفع. ليست كل المدفوعات أو استحقاقات مؤكدة.'},
 {id:'ai',label:'عينة المساعد',sources:['ai'],cost:'صفحة 50 سجل استخدام، بدون فتح محادثات أو تدقيق جديد.'},
 {id:'counts',label:'العدادات الإجمالية',sources:['eventsTotal','eventsAll','installs','usersTotal','tokens','userCounts'],cost:'عدادات خادم حسب الصلاحيات؛ توزيع الإصدارات قد يحتاج استعلامات إضافية وعينة تسمية حتى 100 سجل. تكلفة العد تعتمد على الفهارس وحجم السجلات.'},
 {id:'events',label:'عينة الأحداث',sources:[],cost:'العينة الأكبر: 1000 حدث كحد أقصى من آخر 90 يوم. ليست عدد أشخاص فريدين ولا كل التاريخ.'},
 {id:'queues',label:'عدادات قوائم المراجعة',sources:[],cost:'حتى 7 استعلامات عدّ حسب التبويبات المسموحة. تكلفة المسح غير محدودة بحجم الرقم الراجع.'},
 {id:'auth',label:'طرق الدخول من Auth',sources:[],cost:'قد يقرأ حتى 20000 حساب Auth على صفحات من 500 حساب ويعدّ طلبات الحذف. قراءة مكلفة مستقلة، ليست عينة التطبيق.'},
 {id:'release',label:'مرجع Android والتنزيلات',sources:[],cost:'طلب مرجع النشر المتحقق + طلب أحدث إصدار GitHub. لا يقرأ مستخدمين أو أحداثاً.'}
]
export function overviewFamily(id){return OVERVIEW_FAMILIES.find(row=>row.id===id)||null}
