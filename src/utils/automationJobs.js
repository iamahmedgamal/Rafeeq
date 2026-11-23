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
    description: 'يفحص المصادر الحكومية المعتمدة ويضع التغييرات المكتشفة في طابور المراجعة (Detected → Needs Verification).',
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
    description: 'يقارن بيانات المدارس الجديدة مع الحالية ويحفظ نسخة احتياطية قبل النشر مع منع النشر التلقائي للمصروفات غير الموثقة.',
    retryPolicy: 'max_2_retries_exponential'
  },
  {
    id: 'community_moderation',
    name: 'E. مراقب المجتمع ومكافحة السبام (Community Moderation)',
    schedule: '*/30 * * * *',
    category: 'moderation',
    description: 'يكتشف المنشورات المكررة أو السبام ويرتب بلاغات الأعضاء حسب الأولوية.',
    retryPolicy: 'no_retry'
  },
  {
    id: 'system_health',
    name: 'F. فاحص صحة المنظومة والمصادر (System Health)',
    schedule: '0 */6 * * *',
    category: 'health',
    description: 'يراقب حالة قاعدة البيانات وروابط البوابات الرسمية وحالة مهام المزامنة والإشعارات.',
    retryPolicy: 'max_1_retry'
  },
  {
    id: 'ai_usage_monitor',
    name: 'G. مراقب استهلاك وكاش الذكاء الاصطناعي (AI Usage Monitor)',
    schedule: '0 */4 * * *',
    category: 'ai',
    description: 'يحسب نسبة إصابة الكاش (Cache Hit Ratio)، استهلاك الحصص اليومية، ويرسل تنبيهاً عند تجاوز 80% من الحد اليومي.',
    retryPolicy: 'no_retry'
  }
]
export const IMPLEMENTED_AUTOMATION_JOBS=new Set(['data_watchdog','system_health','ai_usage_monitor'])
