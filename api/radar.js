import {fetchPublicPage,PUBLIC_PAGE_MAX_BYTES} from '../server/_publicPage.js'
import { applyCors } from '../server/_cors.js'
import { requireStaff } from '../server/_auth.js'

export const VERIFIED_SOURCES = [
  {
    sourceId: 'digital_egypt',
    sourceName: 'بوابة مصر الرقمية',
    domain: 'digital.gov.eg',
    officialUrl: 'https://digital.gov.eg',
    sourceType: 'official',
    isVerified: true,
    verificationMethod: 'domain_allowlist',
    lastVerifiedAt: '2026-11-17',
    notes: 'البوابة الرسمية للخدمات الحكومية الرقمية في مصر'
  },
  {
    sourceId: 'sis_egypt',
    sourceName: 'الهيئة العامة للاستعلامات',
    domain: 'sis.gov.eg',
    officialUrl: 'https://www.sis.gov.eg',
    sourceType: 'official',
    isVerified: true,
    verificationMethod: 'domain_allowlist',
    lastVerifiedAt: '2026-11-17',
    notes: 'بوابة المعلومات الحكومية الرسمية'
  },
  {
    sourceId: 'cabinet_egypt',
    sourceName: 'رئاسة مجلس الوزراء المصري',
    domain: 'cabinet.gov.eg',
    officialUrl: 'https://www.cabinet.gov.eg',
    sourceType: 'official',
    isVerified: true,
    verificationMethod: 'domain_allowlist',
    lastVerifiedAt: '2026-11-17',
    notes: 'الموقع الرسمي لمجلس الوزراء'
  },
  {
    sourceId: 'moi_egypt',
    sourceName: 'وزارة الداخلية المصرية',
    domain: 'moi.gov.eg',
    officialUrl: 'https://moi.gov.eg',
    sourceType: 'official',
    isVerified: true,
    verificationMethod: 'domain_allowlist',
    lastVerifiedAt: '2026-11-17',
    notes: 'خدمات الأحوال المدنية والمرور والجوازات'
  },
  {
    sourceId: 'moj_egypt',
    sourceName: 'وزارة العدل المصرية',
    domain: 'jp.gov.eg',
    officialUrl: 'https://www.jp.gov.eg',
    sourceType: 'official',
    isVerified: true,
    verificationMethod: 'domain_allowlist',
    lastVerifiedAt: '2026-11-17',
    notes: 'خدمات الشهر العقاري والتوثيق'
  },
  {
    sourceId: 'egypt_gov',
    sourceName: 'بوابة الحكومة المصرية',
    domain: 'egypt.gov.eg',
    officialUrl: 'https://www.egypt.gov.eg',
    sourceType: 'official',
    isVerified: true,
    verificationMethod: 'domain_allowlist',
    lastVerifiedAt: '2026-11-17',
    notes: 'بوابة الحكومة المركزية'
  },
  {
    sourceId: 'nat_egypt',
    sourceName: 'الهيئة القومية للأنفاق',
    domain: 'nat.gov.eg',
    officialUrl: 'https://www.nat.gov.eg',
    sourceType: 'official',
    isVerified: true,
    verificationMethod: 'domain_allowlist',
    lastVerifiedAt: '2026-11-17',
    notes: 'مشروعات المترو والقطار الكهربائي والمونوريل'
  },
  {
    sourceId: 'enr_egypt',
    sourceName: 'الهيئة القومية لسكك حديد مصر',
    domain: 'enr.gov.eg',
    officialUrl: 'https://obs.enr.gov.eg',
    sourceType: 'official',
    isVerified: true,
    verificationMethod: 'domain_allowlist',
    lastVerifiedAt: '2026-11-17',
    notes: 'مواعيد وأسعار قطارات سكك حديد مصر'
  }
]

const TOPICS = [
  { cat: 'fees', catAr: 'رسوم ومصاريف', q: 'زيادة رسوم استخراج جواز السفر مصر' },
  { cat: 'documents', catAr: 'أوراق ومستندات', q: 'الأوراق المطلوبة بطاقة الرقم القومي ورخصة القيادة مصر' },
  { cat: 'steps', catAr: 'إجراءات وخطوات', q: 'خطوات استخراج فيش جنائي وشهادة ميلاد مصر الرقمية' },
  { cat: 'official_urls', catAr: 'بوابات رسمية', q: 'تحديث بوابة مصر الرقمية خدمات إلكترونية' },
  { cat: 'working_hours', catAr: 'مواعيد العمل', q: 'مواعيد عمل السجل المدني والمرور والشهر العقاري مصر' },
  { cat: 'new_services', catAr: 'خدمات جديدة', q: 'إطلاق خدمة حكومية جديدة وزارة الداخلية العدل مصر' },
  { cat: 'availability', catAr: 'إتاحة وتوقف', q: 'توقف أو إجازة مكاتب الأحوال المدنية والمرور مصر' }
]

export const CURATED_FAMILY_TIPS = [
  { mode: 'family', ageGroup: '0-3 شهور', cat: 'family_0_3m', catAr: 'رضيع 0-3 شهور', title: 'الرضاعة وتنظيم النوم الآمن (0–3 شهور)', summary: 'رضاعة كل 2-3 ساعات حسب الطلب، نوم الطفل على ظهره فقط على مرتبة ثابتة بدون وسائد، ومتابعة تطعيم الدرن وشلل الأطفال وفيتامين D يومياً (400 وحدة) بعد استشارة الطبيب.', source: 'دليل صحة الطفل — وزارة الصحة', isVerifiedSource: true, link: 'https://www.mohp.gov.eg' },
  { mode: 'family', ageGroup: '3-6 شهور', cat: 'family_3_6m', catAr: 'رضيع 3-6 شهور', title: 'تطعيمات الشهر الرابع والسادس وبداية التسنين', summary: 'تأكد من جرعات الخماسي وشلل الأطفال (4 و6 شهور) بمكتب الصحة، راقب زيادة اللعاب أو فرك اللثة بجل/عضاضة باردة نظيفة، وتجنب إعطاء عسل أو لبن بقري قبل إتمام السنة.', source: 'جدول التطعيمات المصري', isVerifiedSource: true, link: 'https://www.mohp.gov.eg' },
  { mode: 'family', ageGroup: '6-12 شهر', cat: 'family_6_12m', catAr: 'طفل 6-12 شهر', title: 'إدخال الطعام التكميلي من الشهر السادس', summary: 'ابدأ بوجبة مهروسة واحدة يومياً (كوسة، جزر، بطاطس، أو سيريال أرز) وراقب أي حساسية لـ 3 أيام قبل إضافة صنف جديد، مع الاستمرار في الرضاعة وشرب مياه مغلية مبردة.', source: 'إرشادات تغذية الرضع', isVerifiedSource: true, link: 'https://www.mohp.gov.eg' },
  { mode: 'family', ageGroup: '1-3 سنوات', cat: 'family_1_3y', catAr: 'طفل 1-3 سنوات', title: 'تطوير اللغة والحركة وفحص الأنيميا', summary: 'شجع الطفل على نطق كلمات قصيرة وقلل الشاشات لأقل من ساعة يومياً، وأجرِ فحص صورة دم/هيموجلوبين عند عمر سنة ونصف مع وجبات غنية بالحديد وفيتامين C.', source: 'دليل نمو الطفل', isVerifiedSource: true, link: 'https://www.mohp.gov.eg' },
  { mode: 'family', ageGroup: 'الكل', cat: 'family_home_meds', catAr: 'تنظيم البيت والأدوية', title: 'مراجعة صلاحية أدوية البيت وحفظها بعيداً عن الرطوبة', summary: 'افرز خزانة الأدوية كل 3 شهور، دوّن تاريخ فتح زجاجات الشراب والقطرات (تنتهي غالباً خلال 14-30 يوماً من الفتح)، واحفظها في مكان مرتفع وجاف بعيداً عن المطبخ والحمام.', source: 'هيئة الدواء المصرية', isVerifiedSource: true, link: 'https://www.edaegypt.gov.eg' }
]

export const CURATED_TRANSIT_EXTRACTS = [
  { mode: 'transit', transitType: 'bus', no: 'BRT-Ring', title: 'الأتوبيس الترددي الدائري (المرحلة الأولى — 30 محطة)', route: 'الإسكندرية الزراعي ← شبرا بنها ← مسطرد ← المرج ← عدلي منصور ← طريق السويس ← المشير طنطاوي ← المعادي ← البحر الأعظم ← المريوطية ← صن كابيتال', fare: '5 - 35 ج حسب عدد المحطات', summary: 'تشغيل 30 محطة على الطريق الدائري بتقاطر 5-10 دقائق وربط تبادلي مع الخط الأول والثالث للمترو وقطار العاصمة LRT والمونوريل.', source: 'الهيئة القومية للأنفاق / وزارة النقل', isVerifiedSource: true, link: 'https://www.nat.gov.eg' },
  { mode: 'transit', transitType: 'bus', no: 'LRT-Capital', title: 'القطار الكهربائي الخفيف (قطار العاصمة LRT — 13 محطة)', route: 'عدلي منصور ← العبور ← المستقبل ← الشروق ← هليوبوليس الجديدة ← بدر ← الروبيكي / العاشر من رمضان ← حدائق العاصمة ← مطار العاصمة ← مدينة الفنون والثقافة', fare: '15 ج (3 محطات) · 20 ج (7 محطات) · 30 ج (أكثر من 7)', summary: 'يربط شرق القاهرة بمدن العبور والشروق وبدر والعاشر من رمضان والعاصمة الإدارية الجديدة.', source: 'شركة RATP Dev Mobility Cairo', isVerifiedSource: true, link: 'https://www.mobilitycairo.com' },
  { mode: 'transit', transitType: 'bus', no: 'Monorail-East', title: 'مونوريل شرق النيل (الاستاد — العاصمة الإدارية — 22 محطة)', route: 'الاستاد ← هشام بركات ← الحي السابع ← المنطقة الحرة ← المشير طنطاوي ← كايرو فيستيفال ← المستشفى الجوي ← النرجس ← المستثمرين ← اللوتس ← بيت الوطن ← مسجد الفتاح العليم ← حي المال والأعمال ← الحي الحكومي ← مدينة العدالة', fare: '15 - 35 ج حسب المسافة', summary: 'يربط مدينة نصر والقاهرة الجديدة بالعاصمة الإدارية ويتبادل الخدمة مع الخط الثالث للمترو في محطة الاستاد ومع LRT في مدينة الفنون.', source: 'الهيئة القومية للأنفاق', isVerifiedSource: true, link: 'https://www.nat.gov.eg' },
  { mode: 'transit', transitType: 'bus', no: 'M15', title: 'خط مواصلات مصر M15 (التجمع الخامس — عبد المنعم رياض)', route: 'الجامعة الأمريكية ← التسعين الجنوبي ← كايرو فيستيفال ← محور المشير ← العباسية ← رمسيس ← عبد المنعم رياض', fare: '25 ج.م (مكيف ذكي)', summary: 'خط أتوبيس مكيف يربط التجمع الخامس بوسط البلد وميدان التحرير.', source: 'دليل خطوط النقل الجماعي بالقاهرة', isVerifiedSource: true, link: 'https://www.cairo.gov.eg' }
]

export const CURATED_TRAIN_EXTRACTS = [
  { mode: 'trains', no: '2025 تالجو', trainType: 'تالجو فاخر (Talgo)', title: 'قطار 2025 تالجو الفاخر (القاهرة ← الإسكندرية)', line: 'القاهرة ← الإسكندرية', dep: '08:00 ص', arr: '10:30 ص', price: 'أولى 350 ج · ثانية 250 ج', stops: ['رمسيس', 'سيدي جابر', 'الإسكندرية'], summary: 'قطار تالجو أسباني فائق السرعة بدون توقفات بينية سوى سيدي جابر.', source: 'الهيئة القومية لسكك حديد مصر', isVerifiedSource: true, link: 'https://obs.enr.gov.eg' },
  { mode: 'trains', no: '2030 تالجو', trainType: 'تالجو فاخر (Talgo)', title: 'قطار 2030 تالجو الفاخر (القاهرة ← أسوان)', line: 'القاهرة ← أسوان', dep: '07:00 م', arr: '06:40 ص', price: 'أولى 700 ج · ثانية 500 ج', stops: ['رمسيس', 'بشتيل', 'الجيزة', 'أسيوط', 'سوهاج', 'قنا', 'الأقصر', 'أسوان'], summary: 'قطار تالجو الليلي السريع لخط الصعيد مع الوقوف في محطة قطارات صعيد مصر ببشتيل.', source: 'الهيئة القومية لسكك حديد مصر', isVerifiedSource: true, link: 'https://obs.enr.gov.eg' },
  { mode: 'trains', no: '1008 روسي', trainType: 'روسي ثالثة مكيفة', title: 'قطار 1008 روسي ثالثة مكيفة (بشتيل / الجيزة ← أسوان)', line: 'الجيزة ← أسوان', dep: '11:15 م', arr: '12:30 م', price: 'أسيوط 105 ج · الأقصر 150 ج · أسوان 195 ج', stops: ['بشتيل', 'الجيزة', 'أسيوط', 'سوهاج', 'قنا', 'الأقصر', 'أسوان'], summary: 'خدمة ثالثة مكيفة اقتصادية مباشرة لمحافظات الصعيد.', source: 'الهيئة القومية لسكك حديد مصر', isVerifiedSource: true, link: 'https://obs.enr.gov.eg' },
  { mode: 'trains', no: '939 إكسبريس', trainType: 'ثالثة مكيفة', title: 'قطار 939 ثالثة مكيفة (القاهرة ← العلمين ← مرسى مطروح)', line: 'القاهرة ← مرسى مطروح', dep: '05:50 ص', arr: '01:40 م', price: '145 ج', stops: ['رمسيس', 'بنها', 'طنطا', 'دمنهور', 'محرم بك', 'العلمين', 'الضبعة', 'مرسى مطروح'], summary: 'قطار الصيف والرحلات المباشر من القاهرة إلى العلمين ومرسى مطروح.', source: 'الهيئة القومية لسكك حديد مصر', isVerifiedSource: true, link: 'https://obs.enr.gov.eg' }
]

export const CURATED_SMART_TIPS = [
  { mode: 'tips', catAr: 'نصيحة مشاوير حكومية', title: 'احجز موعد الشهر العقاري مسبقاً عبر تطبيق أرغب في عمل توكيل', summary: 'لتجنب الزحام في فروع التوثيق، يمكنك الكشف عن كثافة الفروع وحجز دور مسبق أو طلب سيارة توثيق متنقلة عبر بوابة مصر الرقمية.', source: 'بوابة مصر الرقمية', isVerifiedSource: true, link: 'https://digital.gov.eg' },
  { mode: 'tips', catAr: 'نصيحة مواصلات ذكية', title: 'استخدم محطة عدلي منصور أو بشتيل كنقطة تبادل سريعة', summary: 'محطة عدلي منصور تجمع 5 وسائل (مترو 3، قطار العاصمة LRT، الأتوبيس الترددي BRT، السوبر جيت، وقطار السويس)، ومحطة بشتيل تجمع قطارات الصعيد مع الخط الثالث للمترو والمونوريل.', source: 'دليل مواصلات رفيق', isVerifiedSource: true, link: 'https://www.nat.gov.eg' },
  { mode: 'tips', catAr: 'نصيحة للبيت والأسرة', title: 'سجّل قراءات العدادات يوم 1 في الشهر وتجنب القفز للشريحة الأعلى', summary: 'مراجعة استهلاك الكهرباء والمياه في منتصف الشهر عبر حاسبة فواتير رفيق تساعدك على ترشيد الاستهلاك قبل تخطي حاجز الـ 650 أو 1000 ك.و.س.', source: 'جهاز تنظيم مرفق الكهرباء', isVerifiedSource: true, link: 'https://egyptera.org' }
]

const dec = s =>
  String(s || '')
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim()

// Google News items link to news.google.com redirect pages; the publisher's real site is in <source url="…">.
export function pickSourceUrl(x) {
  const m = String(x || '').match(/<source[^>]*\burl="([^"]+)"/i)
  return m ? dec(m[1]) : ''
}

const pick = (x, tag) => {
  const m = String(x || '').match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))
  return m ? dec(m[1]) : ''
}

export function classifyRadarSource(link = '') {
  try {
    const hostname = new URL(link).hostname.toLowerCase().replace(/^www\./, '')
    const matched = VERIFIED_SOURCES.find(
      s => hostname === s.domain || hostname.endsWith(`.${s.domain}`)
    )
    if (matched) {
      return {
        sourceType: matched.sourceType,
        confidence: 'high',
        isVerifiedSource: true,
        matchedSourceId: matched.sourceId,
        workflowStage: 'detected',
        verificationStatus: 'verified_domain'
      }
    }
    // An unlisted *.gov.eg host is NOT trusted: it stays unverified until staff review it.
    if (hostname.endsWith('.gov.eg')) {
      return {
        sourceType: 'third_party',
        confidence: 'low',
        isVerifiedSource: false,
        matchedSourceId: null,
        workflowStage: 'needs_verification',
        verificationStatus: 'gov_domain_unlisted'
      }
    }
  } catch {
    // invalid URL falls through to unverified third_party
  }
  return {
    sourceType: 'third_party',
    confidence: 'low',
    isVerifiedSource: false,
    matchedSourceId: null,
    workflowStage: 'needs_verification',
    verificationStatus: 'needs_manual_review'
  }
}

export function extractStructuredWebItems(htmlOrText = '', targetMode = 'transit', sourceUrl = '') {
  const raw = String(htmlOrText || '')
  const pageTitleMatch = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  const pageTitle = pageTitleMatch ? dec(pageTitleMatch[1].replace(/\s+/g, ' ')) : ''
  const stripped = raw
    .replace(/<script[\s\S]*?<\/script>/gi, '\n')
    .replace(/<style[\s\S]*?<\/style>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h1|h2|h3|h4|br)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]+/g, ' ')
  const lines = stripped.split('\n').map(l => dec(l)).filter(l => l.length >= 18 && l.length <= 360)
  const cls = classifyRadarSource(sourceUrl)
  const out = []
  const seen = new Set()
  for (const line of lines) {
    if (OFF_TOPIC_RE.test(line) || seen.has(line)) continue
    seen.add(line)
    out.push({
      mode: targetMode,
      catAr: targetMode === 'transit' ? 'استخراج مواصلات وخطوط' : targetMode === 'trains' ? 'استخراج قطارات' : targetMode === 'family' ? 'استخراج إرشادات أسرة' : 'استخراج ويب ذكي',
      title: line.slice(0, 110),
      summary: line,
      source: pageTitle || (sourceUrl ? new URL(sourceUrl).hostname : 'استخراج ويب'),
      link: sourceUrl || '',
      sourceUrl: sourceUrl || '',
      ...cls
    })
    if (out.length >= 8) break
  }
  return out
}

const OFF_TOPIC_RE = /(غزة|حرب|قصف|قتلى|شهداء|إسرائيل|نتنياهو|مجزرة|انتخابات|برلمان|ترامب|حماس|أوكرانيا)/i

export default async function handler(req, res) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  // Scheduled calls must present the shared secret (Vercel sends "Authorization: Bearer $CRON_SECRET").
  const isCron = !!process.env.CRON_SECRET && req.headers.authorization === `Bearer ${process.env.CRON_SECRET}`
  if (!isCron) {
    const a = await requireStaff(req, 'services')
    if (!a.ok) return res.status(a.status).json({ error: a.error })
  }

  // Direct Web URL / Text Extraction POST endpoint (non-news structured web extraction)
  if (req.method === 'POST') {
    const body = typeof req.body === 'object' && req.body ? req.body : {}
    const targetMode = String(body.targetMode || 'transit')
    const targetUrl = String(body.url || '').trim()
    const rawText = String(body.rawText || '').trim()
    if(!['gov','transit','trains','family','schools','tips'].includes(targetMode)||Buffer.byteLength(rawText)>PUBLIC_PAGE_MAX_BYTES)return res.status(400).json({error:'Unsupported extraction request'})
    let htmlContent = rawText,sourceUrl=targetUrl
    if (!htmlContent && targetUrl) {
      try {
        const page=await fetchPublicPage(targetUrl)
        htmlContent=page.text;sourceUrl=page.url
      } catch {return res.status(400).json({error:'Public page unavailable or unsupported. Paste a bounded text excerpt instead.'})}
    }
    if(sourceUrl){try{const parsed=new URL(sourceUrl);if(!['http:','https:'].includes(parsed.protocol)||parsed.username||parsed.password)throw Error('Invalid source')}catch{return res.status(400).json({error:'Invalid source address'})}}
    const extracted = extractStructuredWebItems(htmlContent, targetMode, sourceUrl)
    return res.status(200).json({
      items: extracted,
      verifiedSources: VERIFIED_SOURCES,
      checkedAt: new Date().toISOString(),
      mode: targetMode,
      topicCount: extracted.length
    })
  }

  const mode = String(req.query?.mode || 'gov')
  const items = []
  const seen = new Set()

  if (mode === 'family') {
    return res.status(200).json({ items: CURATED_FAMILY_TIPS, verifiedSources: VERIFIED_SOURCES, checkedAt: new Date().toISOString(), mode, topicCount: CURATED_FAMILY_TIPS.length })
  }
  if (mode === 'transit') {
    return res.status(200).json({ items: CURATED_TRANSIT_EXTRACTS, verifiedSources: VERIFIED_SOURCES, checkedAt: new Date().toISOString(), mode, topicCount: CURATED_TRANSIT_EXTRACTS.length })
  }
  if (mode === 'trains') {
    return res.status(200).json({ items: CURATED_TRAIN_EXTRACTS, verifiedSources: VERIFIED_SOURCES, checkedAt: new Date().toISOString(), mode, topicCount: CURATED_TRAIN_EXTRACTS.length })
  }
  if (mode === 'tips') {
    return res.status(200).json({ items: CURATED_SMART_TIPS, verifiedSources: VERIFIED_SOURCES, checkedAt: new Date().toISOString(), mode, topicCount: CURATED_SMART_TIPS.length })
  }

  if (mode === 'schools') {
    // A source that did not answer is not a source with nothing new. The screen reads this flag instead of
    // showing an empty result as «the scan found nothing».
    let sourceFailed = false
    try {
      const ctrl = new AbortController()
      const t = setTimeout(() => ctrl.abort(), 6000)
      const hdrs = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36', 'Accept': 'application/json' }
      let r = await fetch('https://egyptschools.info/wp-json/wp/v2/job_listing?per_page=12&_fields=title,link,date', { signal: ctrl.signal, headers: hdrs })
      if (!r.ok) r = await fetch('https://egyptschools.info/wp-json/wp/v2/school?per_page=12&_fields=title,link,date', { signal: ctrl.signal, headers: hdrs })
      if (!r.ok) r = await fetch('https://egyptschools.info/wp-json/wp/v2/posts?per_page=12&_fields=title,link,date', { signal: ctrl.signal, headers: hdrs })
      clearTimeout(t)
      if (!r.ok) sourceFailed = true
      if (r.ok) {
        const list = await r.json()
        for (const s of (Array.isArray(list) ? list : [])) {
          const title = dec(s?.title?.rendered || '')
          if (!title) continue
          items.push({ mode: 'schools', cat: 'schools', catAr: 'دليل المدارس', source: 'EgyptSchools', isVerifiedSource: false, sourceType: 'third_party', workflowStage: 'needs_verification', verificationStatus: 'needs_manual_review', title, link: s.link || 'https://egyptschools.info', pubDate: s.date || '' })
        }
      }
    } catch { sourceFailed = true }
    return res.status(200).json({ items, verifiedSources: VERIFIED_SOURCES, checkedAt: new Date().toISOString(), mode, topicCount: items.length, sourceFailed })
  }

  const activeTopics = TOPICS
  // One topic that did not answer leaves the scan incomplete, and the screen has to be able to say so.
  let failedTopics = 0
  await Promise.all(
    activeTopics.map(async t => {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 4500)
      try {
        const r = await fetch(
          `https://news.google.com/rss/search?q=${encodeURIComponent(t.q + ' when:30d')}&hl=ar&gl=EG&ceid=EG:ar`,
          { signal: ctrl.signal }
        )
        clearTimeout(timer)
        if (!r.ok) { failedTopics += 1; return }
        const xml = await r.text()
        xml
          .split('<item>')
          .slice(1, 5)
          .forEach(x => {
            const title = pick(x, 'title')
            const link = pick(x, 'link')
            const source = pick(x, 'source') || 'أخبار'
            const pubDate = pick(x, 'pubDate')
            if (!title || seen.has(title) || OFF_TOPIC_RE.test(title)) return
            seen.add(title)
            const sourceUrl = pickSourceUrl(x)
            const cls = classifyRadarSource(sourceUrl || link)
            items.push({
              mode,
              ageGroup: t.ageGroup || '',
              cat: t.cat,
              catAr: t.catAr,
              source,
              ...cls,
              title,
              link,
              sourceUrl,
              pubDate
            })
          })
      } catch {
        clearTimeout(timer)
        failedTopics += 1
      }
    })
  )

  res.status(200).json({
    items,
    verifiedSources: VERIFIED_SOURCES,
    checkedAt: new Date().toISOString(), failedTopics,
    mode,
    topicCount: activeTopics.length
  })
}
