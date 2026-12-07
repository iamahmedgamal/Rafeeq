// Turns a question into an answer built from the app's own service data, in Egyptian dialect,
// with no model call. Everything printed here comes from src/data/services.js: nothing is invented.
import { BUILTIN } from '../data/services.js'

// Same normalisation the guidance helper uses: hamza forms, ta marbuta, alef maqsura, diacritics.
export const normalizeAr = value => String(value || '').toLowerCase()
  .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/[ًٌٍَُِّْـ]/g, '')
  .replace(/[^\p{L}\p{N} ]+/gu, ' ')
  .replace(/\s+/g, ' ').trim()

// Crude Arabic stem: drop the article, the common possessive/plural endings, so «بطاقتي» meets «بطاقة».
const stem = word => {
  let w = word.replace(/^ال/, '')
  for (const suffix of ['هم', 'ها', 'نا', 'ات', 'ين', 'ون', 'تي', 'ي', 'ه', 'ك', 'ا']) {
    if (w.length - suffix.length >= 3 && w.endsWith(suffix)) { w = w.slice(0, -suffix.length); break }
  }
  return w
}
const stems = text => normalizeAr(text).split(' ').filter(w => w.length > 2).map(stem).filter(w => w.length > 2)

// Words that say nothing about which service is meant.
const WEAK = new Set(['خدمه', 'خدمات', 'اوراق', 'ورق', 'طلب', 'استخراج', 'استعلام', 'ازاي', 'ايه', 'اعمل', 'عايز', 'محتاج', 'فين', 'كام', 'سعر', 'رسوم', 'طريقه', 'خطوات', 'اللي', 'عشان', 'بتاع', 'حاجه', 'دلوقتي', 'بعد', 'قبل', 'لو', 'انا', 'هو', 'هي', 'مش', 'من', 'في', 'علي', 'عن', 'الي', 'مع', 'او', 'و'])

// The way people actually ask, mapped to the service that answers it. Rules win over token scoring.
const LOSS = /(ضاع|ضاعت|ضايع|ضايعه|فقد|فقدت|مفقود|سرق|سرقت|اتسرق|تلف|تلفت|اتلف|كسرو|كسرت|بدل فاقد|بدل تالف|وقعت مني)/
const RULES = [
  { id: 'id-lost', test: q => /بطاق/.test(q) && (LOSS.test(q) || /بدل/.test(q)) && !/تموين|ضريب|تامين|متكامله/.test(q) },
  { id: 'ration-card', test: q => /تموين/.test(q) },
  { id: 'id-card', test: q => /بطاق/.test(q) && /رقم قومي|قومي|سجل مدني|هويه|اول مره/.test(q) },
  { id: 'lost-driving-license', test: q => /رخص/.test(q) && /قياده|سواقه/.test(q) && (LOSS.test(q) || /بدل|جدد|تجديد/.test(q)) },
  { id: 'vehicle-license-lost', test: q => /رخص/.test(q) && /عربيه|سياره|مركب/.test(q) && (LOSS.test(q) || /بدل/.test(q)) },
  { id: 'car-license-renewal', test: q => /رخص/.test(q) && /عربيه|سياره/.test(q) && /جدد|تجديد|فحص/.test(q) },
  { id: 'passport-renew', test: q => /جواز|باسبور/.test(q) && /جدد|تجديد|ينتهي|خلص/.test(q) },
  { id: 'passport', test: q => /جواز سفر|باسبور|passport/.test(q) },
  { id: 'criminal-record', test: q => /فيش|صحيفه الحاله|حاله جنائيه|سوابق/.test(q) },
  { id: 'birth-cert', test: q => /ميلاد/.test(q) },
  { id: 'death-cert', test: q => /وفاه|وفاه/.test(q) },
  { id: 'marriage-doc', test: q => /قسيمه|وثيقه زواج|وثيقه الجواز/.test(q) },
  { id: 'divorce-doc-mechanized', test: q => /طلاق/.test(q) },
  { id: 'family-record', test: q => /قيد عائلي|قيد العائله/.test(q) },
  { id: 'military-cert', test: q => /جيش|تجنيد|الموقف من التجنيد|شهاده الجيش/.test(q) },
  { id: 'notary', test: q => /توكيل|شهر عقاري|توثيق/.test(q) && !/بيع سياره|بيع عربيه/.test(q) },
  { id: 'car-poa', test: q => /توكيل/.test(q) && /بيع سياره|بيع عربيه/.test(q) },
  { id: 'traffic-fines', test: q => /مخالفات/.test(q) },
  { id: 'smart-electricity-meter', test: q => /عداد/.test(q) && /كودي|ذكي/.test(q) },
  { id: 'electricity-tariff', test: q => /كهربا/.test(q) && /شرائح|سعر|اسعار|فاتوره/.test(q) },
  { id: 'power-bill-installment', test: q => /كهربا/.test(q) && /مديونيه|تقسيط|تظلم/.test(q) },
  { id: 'fuel-prices', test: q => /بنزين|سولار|بوتاجاز|كيروسين/.test(q) },
  { id: 'social-insurance-print', test: q => /برنت|رقم تاميني|تامينات/.test(q) },
  { id: 'takaful', test: q => /تكافل|كرامه/.test(q) },
  { id: 'state-treatment', test: q => /علاج علي نفقه/.test(q) },
  { id: 'universal-health', test: q => /تامين صحي شامل/.test(q) },
  { id: 'real-estate-tax', test: q => /ضريبه عقاريه/.test(q) },
  { id: 'income-tax', test: q => /ضريبه الدخل|شرائح الضريبه/.test(q) },
  { id: 'tax-card', test: q => /بطاقه ضريبيه|بطاقه ضريب/.test(q) },
  { id: 'commercial-reg', test: q => /سجل تجاري/.test(q) },
  { id: 'iscore-bounced-cheques', test: q => /شيكات|مرتده/.test(q) },
  { id: 'iscore-credit-report', test: q => /تقرير ائتماني|iscore/.test(q) },
  { id: 'travel-permit', test: q => /تصريح سفر/.test(q) },
  { id: 'address-change', test: q => /تغيير محل الاقامه|اغير العنوان/.test(q) }
]

const byId = new Map(BUILTIN.map(service => [service.id, service]))

// Returns the service whose own page answers this question, or null when nothing fits well enough.
export function matchService(question) {
  const q = normalizeAr(question)
  if (q.length < 4) return null
  for (const rule of RULES) {
    if (rule.test(q)) {
      const service = byId.get(rule.id)
      if (service) return service
    }
  }
  // Fallback: shared meaningful stems between the question and a service name. Only a clear winner counts.
  const asked = new Set(stems(q).filter(word => !WEAK.has(word)))
  if (!asked.size) return null
  let best = null, bestScore = 0, tie = false
  for (const service of BUILTIN) {
    const named = new Set(stems(service.name || '').filter(word => !WEAK.has(word)))
    let score = 0
    for (const word of named) if (asked.has(word)) score += 1
    if (score > bestScore) { best = service; bestScore = score; tie = false }
    else if (score === bestScore && score > 0) tie = true
  }
  return bestScore >= 2 && !tie ? best : null
}

// Drops the source citations that the data carries in brackets; they belong at the bottom, not in a chat bubble.
const plain = value => String(value || '').replace(/\([^()]*\)/g, '').replace(/\s{2,}/g, ' ').replace(/\s+([،.؛:!؟])/g, '$1').replace(/[.،]\s*$/, '').trim()

// Research voice («لم نثبت», «غير متحقق») and the page's own boundary sentence («الصفحة دي فيها الأوراق
// واللينك الرسمي…») belong in the source notes, never in a chat bubble: an answer must not open with a disclaimer.
const RESEARCH_VOICE = /(لم نثبت|لم نقدم|لم نتحقق|لم تتأكد|لم يتأكد|غير متحقق|غير محسوم|غير مؤكد|مش إثبات|متحققين|قائمة موحدة حالية|الصفحة دي فيها الأوراق واللينك الرسمي|الرسوم والخطوات مش منشورة على البوابة|الرسوم مش منشورة على البوابة|الخطوات التفصيلية مش منشورة)/
const userFacing = value => {
  const text = plain(value)
  return text && !RESEARCH_VOICE.test(text) ? text : ''
}

const sentences = value => plain(value).split(/(?<=[.؟!؛])\s+/).filter(Boolean)

// The answer itself: an intro line from the service's own data, then its own steps, then the facts as a card.
export function buildServiceAnswer(service, { lang = 'ar', question = '' } = {}) {
  if (!service) return null
  const en = lang === 'en'
  // «ضاعت بطاقتي» is the lost case: do not answer it with the damaged-card papers.
  const lostOnly = /(ضاع|ضاعت|ضايع|فقد|فقدت|مفقود|سرق|سرقت|اتسرق)/.test(normalizeAr(question))
  const forCase = value => !lostOnly || !/تالف/.test(value) || /فاقد|مسروق/.test(value)
  const steps = (service.steps || []).map(userFacing).filter(Boolean).filter(forCase).slice(0, 3)
  const docs = (service.docs || []).map(userFacing).filter(Boolean).filter(forCase).slice(0, 1)
  // A service's rows are not all prices: a row can state that no tariff is published, and a figure can come from
  // a press report. The answer takes the first row that carries a figure, and never prints that figure bare.
  const feeRows = (service.fees || []).filter(row => row && String(row.price || '').trim())
  const priced = feeRows[0]
  const pressRow = feeRows.find(row => row.state === 'reported' || row.state === 'unofficial' || row.sourceKind === 'news')
  const absent = (service.fees || []).find(row => row && row.state === 'not_published' && String(row.verdictText || '').trim())
  const facts = []
  if (docs.length) facts.push({ label: en ? 'Papers' : 'الأوراق', value: docs.join(' · ') })
  if (priced) {
    // The badge the screen draws for a row travels with the number here too: a press figure says so, and a figure
    // from a page with no update date does not read as today's price.
    const tag = priced === pressRow || priced.state === 'unofficial'
      ? (en ? ' (unofficial)' : ' (غير رسمي)')
      : priced.state === 'undated' ? (en ? ' (page undated)' : ' (صفحة بلا تاريخ)') : ''
    const extra = priced !== pressRow && pressRow ? (en ? ' · Unofficial: ' : ' · غير رسمي: ') + plain(pressRow.price) : ''
    facts.push({ label: en ? 'Fee' : 'الرسوم', value: plain(priced.price) + tag + extra })
  } else if (absent) {
    facts.push({ label: en ? 'Fee' : 'الرسوم', value: plain(absent.verdictText) })
  }
  if (service.office) facts.push({ label: en ? 'Where' : 'المكتب', value: plain(service.office) })
  const onlineAll = service.online ? sentences(service.online) : []
  const online = onlineAll.filter(line => !RESEARCH_VOICE.test(line))
  const delivery = online.find(line => /التسليم|ساعه|ساعات/.test(line))
  if (delivery && delivery !== online[0]) facts.push({ label: en ? 'Delivery' : 'التسليم', value: delivery })
  const intro = (online.length ? online : onlineAll.filter(line => !RESEARCH_VOICE.test(line))).slice(0, 2).join(' ')
  const text = [intro, ...steps.map(step => '• ' + step)].filter(Boolean).join('\n')
  return {
    serviceId: service.id,
    name: service.name,
    text,
    facts,
    sourceUrl: service.sourceUrl || service.link || '',
    sourceTitle: service.sourceTitle || '',
    checkedAt: service.checkedAt || '',
    lang
  }
}

// Instant answer for a question the app already holds data for, or null.
export function instantServiceAnswer(question, lang = 'ar') {
  return buildServiceAnswer(matchService(question), { lang, question })
}

// The compact shape the API gets when the app matched a service but the answer still needs the model
// (an English question, for example): the service's own facts, and nothing else.
export function servicePromptContext(service) {
  if (!service) return null
  return {
    name: service.name,
    steps: (service.steps || []).slice(0, 5),
    docs: (service.docs || []).slice(0, 4),
    fees: service.fees || [],
    office: service.office || '',
    checkedAt: service.checkedAt || '',
    sourceUrl: service.sourceUrl || service.link || ''
  }
}
