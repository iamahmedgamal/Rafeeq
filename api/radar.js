import { requireStaff } from './_auth.js'

export const VERIFIED_SOURCES = [
  {
    sourceId: 'digital_egypt',
    sourceName: 'بوابة مصر الرقمية',
    domain: 'digital.gov.eg',
    officialUrl: 'https://digital.gov.eg',
    sourceType: 'official',
    isVerified: true,
    verificationMethod: 'domain_allowlist',
    lastVerifiedAt: '2026-11-15',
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
    lastVerifiedAt: '2026-11-15',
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
    lastVerifiedAt: '2026-11-15',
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
    lastVerifiedAt: '2026-11-15',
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
    lastVerifiedAt: '2026-11-15',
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
    lastVerifiedAt: '2026-11-15',
    notes: 'بوابة الحكومة المركزية'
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


const SCHOOLS_TOPICS = [
  { cat: 'schools', catAr: 'مدارس وتنسيق', q: 'تنسيق المدارس الرسمية واللغات والتجريبية مصر' },
  { cat: 'schools', catAr: 'تقديم المدارس', q: 'موعد التقديم للمدارس اليابانية والنيل والـ STEM مصر' }
]
const FAMILY_TOPICS = [
  { cat: 'family_0_3m', ageGroup: '0-3 شهور', catAr: 'رضيع 0-3 شهور', q: 'نصائح تغذية ونوم وتطعيمات الرضيع من عمر يوم لـ 3 شهور وزارة الصحة' },
  { cat: 'family_3_6m', ageGroup: '3-6 شهور', catAr: 'رضيع 3-6 شهور', q: 'تطور الطفل وبداية الأكل التكميلي من 3 إلى 6 شهور صحة الطفل' },
  { cat: 'family_6_12m', ageGroup: '6-12 شهر', catAr: 'طفل 6-12 شهر', q: 'وجبات وتطعيمات ومهارات الطفل من 6 إلى 12 شهر' }
]

const CURATED_FAMILY_TIPS = [
  { mode: 'family', ageGroup: '0-3 شهور', cat: 'family_0_3m', catAr: 'رضيع 0-3 شهور', title: 'الرضاعة وتنظيم النوم الآمن (0–3 شهور)', summary: 'رضاعة كل 2-3 ساعات حسب الطلب، نوم الطفل على ظهره فقط على مرتبة ثابتة بدون وسائد، ومتابعة تطعيم الدرن وشلل الأطفال وفيتامين D يومياً (400 وحدة) بعد استشارة الطبيب.', source: 'دليل صحة الطفل — وزارة الصحة', isVerifiedSource: true, link: 'https://www.mohp.gov.eg' },
  { mode: 'family', ageGroup: '3-6 شهور', cat: 'family_3_6m', catAr: 'رضيع 3-6 شهور', title: 'تطعيمات الشهر الرابع والسادس وبداية التسنين', summary: 'تأكد من جرعات الخماسي وشلل الأطفال (4 و6 شهور) بمكتب الصحة، راقب زيادة اللعاب أو فرك اللثة بجل/عضاضة باردة نظيفة، وتجنب إعطاء عسل أو لبن بقري قبل إتمام السنة.', source: 'جدول التطعيمات المصري', isVerifiedSource: true, link: 'https://www.mohp.gov.eg' },
  { mode: 'family', ageGroup: '6-12 شهر', cat: 'family_6_12m', catAr: 'طفل 6-12 شهر', title: 'إدخال الطعام التكميلي من الشهر السادس', summary: 'ابدأ بوجبة مهروسة واحدة يومياً (كوسة، جزر، بطاطس، أو سيريال أرز) وراقب أي حساسية لـ 3 أيام قبل إضافة صنف جديد، مع الاستمرار في الرضاعة وشرب مياه مغلية مبردة.', source: 'إرشادات تغذية الرضع', isVerifiedSource: true, link: 'https://www.mohp.gov.eg' },
  { mode: 'family', ageGroup: '1-3 سنوات', cat: 'family_1_3y', catAr: 'طفل 1-3 سنوات', title: 'تطوير اللغة والحركة وفحص الأنيميا', summary: 'شجع الطفل على نطق كلمات قصيرة وقلل الشاشات لأقل من ساعة يومياً، وأجرِ فحص صورة دم/هيموجلوبين عند عمر سنة ونصف مع وجبات غنية بالحديد وفيتامين C.', source: 'دليل نمو الطفل', isVerifiedSource: true, link: 'https://www.mohp.gov.eg' }
]

const dec = s =>
  s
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
  const m = x.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))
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

const OFF_TOPIC_RE = /(غزة|حرب|قصف|قتلى|شهداء|إسرائيل|نتنياهو|مجزرة|انتخابات|برلمان|ترامب|حماس|أوكرانيا)/i

export default async function handler(req, res) {
  res.setHeader?.('Access-Control-Allow-Origin', '*')
  res.setHeader?.('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader?.('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  if (req.method === 'OPTIONS') return res.status(204).end()
  // Scheduled calls must present the shared secret (Vercel sends "Authorization: Bearer $CRON_SECRET").
  // A client-supplied header such as x-vercel-cron is NOT proof of a cron call.
  const isCron = !!process.env.CRON_SECRET && req.headers.authorization === `Bearer ${process.env.CRON_SECRET}`
  if (!isCron) {
    const a = await requireStaff(req, 'services')
    if (!a.ok) return res.status(a.status).json({ error: a.error })
  }

  const mode = String(req.query?.mode || 'gov')
  const items = []
  const seen = new Set()

  if (mode === 'family') {
    return res.status(200).json({ items: CURATED_FAMILY_TIPS, verifiedSources: VERIFIED_SOURCES, checkedAt: new Date().toISOString(), mode, topicCount: CURATED_FAMILY_TIPS.length })
  }

  if (mode === 'schools') {
    try {
      const ctrl = new AbortController()
      const t = setTimeout(() => ctrl.abort(), 6000)
      const hdrs = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36', 'Accept': 'application/json' }
      let r = await fetch('https://egyptschools.info/wp-json/wp/v2/job_listing?per_page=12&_fields=title,link,date', { signal: ctrl.signal, headers: hdrs })
      if (!r.ok) r = await fetch('https://egyptschools.info/wp-json/wp/v2/school?per_page=12&_fields=title,link,date', { signal: ctrl.signal, headers: hdrs })
      if (!r.ok) r = await fetch('https://egyptschools.info/wp-json/wp/v2/posts?per_page=12&_fields=title,link,date', { signal: ctrl.signal, headers: hdrs })
      clearTimeout(t)
      if (r.ok) {
        const list = await r.json()
        for (const s of (Array.isArray(list) ? list : [])) {
          const title = dec(s?.title?.rendered || '')
          if (!title) continue
          items.push({ mode: 'schools', cat: 'schools', catAr: 'دليل المدارس', source: 'EgyptSchools', isVerifiedSource: false, sourceType: 'third_party', workflowStage: 'needs_verification', verificationStatus: 'needs_manual_review', title, link: s.link || 'https://egyptschools.info', pubDate: s.date || '' })
        }
      }
    } catch {}
    return res.status(200).json({ items, verifiedSources: VERIFIED_SOURCES, checkedAt: new Date().toISOString(), mode, topicCount: items.length })
  }

  const activeTopics = TOPICS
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
      }
    })
  )

  res.status(200).json({
    items,
    verifiedSources: VERIFIED_SOURCES,
    checkedAt: new Date().toISOString(),
    mode,
    topicCount: activeTopics.length
  })
}
