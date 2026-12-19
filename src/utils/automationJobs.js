// Shared identities only. A listed future task is not an implemented scheduler.
export const AUTOMATION_JOBS = [
  {
    id: 'data_watchdog',
    name: 'A. مراقب جودة وحداثة البيانات (Data Watchdog)',
    schedule: '0 2 * * *',
    category: 'data_quality',
    description: 'يفحص السجلات القديمة، يتحقق من صحة الإحداثيات الجغرافية، ويكتشف التكرارات في الأماكن والخدمات.',
    retryPolicy: 'max_2_retries_exponential'
  },
  {
    id: 'gov_radar',
    name: 'B. رادار المصالح والرسوم الحكومية (Government Radar)',
    schedule: '0 5 * * *',
    category: 'radar',
    description: 'يفحص المصادر الحكومية المعتمدة ويضع التغييرات المكتشفة في طابور المراجعة (اتكشف ← محتاج تحقق).',
    retryPolicy: 'max_2_retries_exponential'
  },
  {
    id: 'places_sync',
    name: 'C. مزامنة وتدقيق الأماكن الجغرافية (Places Sync)',
    schedule: '0 4 * * 1',
    category: 'location',
    description: 'يدقق مكاتب السجل المدني والجوازات والشهر العقاري والمرور ولا يستبدل أي سجل موثق بدون مراجعة.',
    retryPolicy: 'max_1_retry'
  },
  {
    id: 'school_sync',
    name: 'D. مزامنة ومراجعة دليل المدارس (School Sync)',
    schedule: '0 3 * * *',
    category: 'catalog',
    description: 'يقارن آخر نسخة مصدر محفوظة بعينة من السجلات الحالية بهوياتها فقط. مراجعة يدوية، من غير جلب مصدر جديد أو تغيير أو نشر مصروفات.',
    retryPolicy: 'max_2_retries_exponential'
  },
  {
    id: 'community_moderation',
    name: 'E. مراقب المجتمع ومكافحة السبام (Community Moderation)',
    schedule: '*/30 * * * *',
    category: 'moderation',
    description: 'مراجعة يدوية لأحدث 80 منشور و 80 بلاغ: تشابه النصوص وأولوية بلاغات الأعضاء فقط، من غير حذف أو حظر.',
    retryPolicy: 'no_retry'
  },
  {
    id: 'system_health',
    name: 'F. فاحص صحة المنظومة والمصادر (System Health)',
    schedule: '0 */6 * * *',
    category: 'health',
    description: 'فحص إعدادات المنظومة فقط: وجود إعداد قاعدة البيانات وعدد المراجع المسجلة. مش اختبار اتصال أو روابط أو وصول إشعارات.',
    retryPolicy: 'max_1_retry'
  },
  {id:'source_health',name:'فحص وصول المصادر العامة',schedule:'manual',category:'health',description:'فحص يدوي لثلاث صفحات عامة ثابتة: مصر الرقمية والداخلية ومحافظة القاهرة، بحد 6 ثواني و 256 كيلوبايت لكل صفحة. مفيش سعر أو نشر أو مراقبة دورية. الوصول مش ضمان صحة البيانات أو شروط استخدامها.',retryPolicy:'no_retry'},
  {
    id: 'ai_usage_monitor',
    name: 'G. مراقب استهلاك وكاش الذكاء الاصطناعي (AI Usage Monitor)',
    schedule: '0 */4 * * *',
    category: 'ai',
    description: 'عينة حتى 300 سجل للمساعد لحساب إصابات الكاش والبدائل داخل العينة فقط. مش إجمالي يومي ومفيش تنبيه حد 80%.',
    retryPolicy: 'no_retry'
  }
]
export const IMPLEMENTED_AUTOMATION_JOBS=new Set(['source_health','data_watchdog','system_health','ai_usage_monitor','community_moderation','school_sync'])
// No scheduler runs these, but a person feeds the queue by hand, so the card must not say «غير منفّذ»: that wording is
// reserved for a job with no path at all. gov_radar's review queue is live and staffed, places_sync has no path.
export const MANUAL_ONLY_AUTOMATION_JOBS=new Set(['gov_radar'])
// Muse's removal list (19 Dec 2026): a card that promises a capability with no proven runner reads as a control the
// owner does not have. Places Sync has no path at all, so its card leaves the screen until a real send/run proves it.
// The job stays in AUTOMATION_JOBS and in the server copy: this hides the card, it does not delete the identity.
export const HIDDEN_AUTOMATION_JOBS=new Set(['places_sync'])
