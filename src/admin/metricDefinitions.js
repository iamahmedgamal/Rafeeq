// The average is kept because older screens read it, but the number the dashboard leads with is the median: a handful
// of 105s and 259s answers from a model that has since changed move an average by thousands of milliseconds and say
// nothing about a normal request. SLOW_MS is where a person notices the wait, so the share above it is reported
// beside the median rather than left to be guessed from it.
export const AI_SLOW_MS = 9000
export function summarizeAiUsage(logs) {
  if (!Array.isArray(logs)) return { total: null, ok: null, fallback: null, avgMs: null, medianMs: null, slow: null, latencySamples: null }
  const latencies = logs.map(log => log.latencyMs).filter(value => typeof value === 'number' && Number.isFinite(value) && value >= 0)
  const sorted = [...latencies].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return {
    total: logs.length,
    ok: logs.filter(log => log.ok === true && log.fallbackUsed !== true).length,
    fallback: logs.filter(log => log.fallbackUsed === true).length,
    avgMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null,
    medianMs: latencies.length ? Math.round(sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2) : null,
    slow: latencies.filter(value => value > AI_SLOW_MS).length,
    latencySamples: latencies.length
  }
}

export const METRIC_DEFINITIONS = [
  ['من الإطلاق', 'كل العدادات بتحسب من ليلة الإطلاق 2 ديسمبر 2026 الساعة 21:43 بتوقيت القاهرة. السجلات الأقدم مخفية من الأرقام ومش ممسوحة. أول ظهور (firstSeen) هو اللي بيحدد المستخدم، والحدث بوقته. سجلات ربط الإشعارات مش مفلترة لأنها من غير تاريخ مؤكد.'],
  ['حسابات Google', 'كل حساب Auth مربوط بجوجل مرة واحدة، حتى لو ليه طرق دخول تانية. عند تعذر Auth: الطريقة المحفوظة في عينة التطبيق فقط. مش إجمالي تنزيلات ولا متصلين.'],
  ['الزوار', 'سجلات الطريقة المحفوظة فيها anonymous في عينة التطبيق، بحد أقصى 1000 سجل. غياب الإيميل أو طرق Auth مش دليل إن الحساب زائر.'],
  ['النشاط والظهور', 'نشط: آخر ظهور مسجل، أو أول ظهور عند غيابه، خلال 24 ساعة / 7 أيام / 30 يوم. الظهور الحديث منفصل: لقطة presence يدوية، حتى 200 معرّف حساب مع فحص سجل إضافي للنقص. الرقم بيقل محلياً بعد 3 دقايق من توقيت السجل؛ مفيش إضافة ظهور جديد بدون قراءة جديدة. دي إشارات مسجلة، مش ضمان اتصال حي. التواريخ المستقبلية أو غير الصالحة مستبعدة.'],
  ['الرسوم اليومية', 'أيام تقويمية بتوقيت القاهرة. أول ظهور مش تاريخ إنشاء حساب. أحداث الاستخدام مش عدد أشخاص فريدين. البيانات المستقبلية مستبعدة.'],
  ['مصادر محدودة', 'المستخدمين: صفحة 50 سجل بأول ظهور من الإطلاق، و«حمّل 50 كمان» بيكمّل. ملفات المجتمع: صفحة 50 ملف من غير ترتيب نشاط. الأحداث في الرسم: أحدث 5000 خلال 90 يوم. المنصة والإصدار من عينة المستخدمين فقط.'],
  ['التنزيلات والتثبيت', 'GitHub: عداد تنزيل ملف rafeeq.apk في أحدث Release فقط، مش أشخاص فريدين. تثبيتات التطبيق: أحداث install المسجلة، مش عدد أجهزة مثبتة حاليًا.'],
  ['Pro والمدفوعات', 'Pro: علامة isPro في ملفات المجتمع المحملة، مش تحقق صلاحية اشتراك. المدفوعات: غير الاختبارية بحالة activated أو code_sent، وبمبلغ موجب وعملة EGP أو USD، ضمن أحدث 200 طلب فقط.'],
  ['الإشعارات', 'عدد مستندات fcmTokens. وجود سجل ربط مش إثبات إن الإذن أو التوكن صالح حاليًا، ولا ضمان وصول. مفيش نسبة تغطية محسوبة من مجموعات مختلفة.'],
  ['المراجعات', 'عداد خادم مستقل لكل قائمة مسموحة. الدفع ينتظر المراجعة في pending أو processing أو approved أو needs_info. ممنوع/فشل المصدر مش صفر.'],
  ['المساعد', 'أحدث 100 سجل فقط. الاحتياطي: fallbackUsed = true. متوسط الزمن من latencyMs الرقمي الصالح غير السالب فقط، مش من قيم ناقصة محسوبة بصفر.']
]

const count = value => Number.isSafeInteger(value) && value >= 0
export function validAuthMetricSummary(value) {
  if(!value||value.providerMode!=='linked-memberships'||!count(value.total)||!value.byProvider||typeof value.byProvider!=='object'||Array.isArray(value.byProvider))return false
  return Object.values(value.byProvider).every(n=>count(n)&&n<=value.total)&&
    ['linkedMultiple','verified','disabled','new7','new30','active30'].every(key=>count(value[key])&&value[key]<=value.total)&&
    typeof value.truncated==='boolean'
}
