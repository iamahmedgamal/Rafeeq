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

const dec = s =>
  s
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim()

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

export default async function handler(req, res) {
  const a = await requireStaff(req, 'services')
  if (!a.ok) return res.status(a.status).json({ error: a.error })

  const items = []
  const seen = new Set()

  await Promise.all(
    TOPICS.map(async t => {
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
            if (!title || seen.has(title)) return
            seen.add(title)
            const cls = classifyRadarSource(link)
            items.push({
              cat: t.cat,
              catAr: t.catAr,
              source,
              ...cls,
              title,
              link,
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
    topicCount: TOPICS.length
  })
}
