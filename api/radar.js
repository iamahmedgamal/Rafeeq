import { requireStaff } from './_auth.js'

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

const isOfficialSource = (source = '', link = '') =>
  /gov\.eg|sis\.gov\.eg|cabinet|رئاسة|الداخلية|العدل|الخارجية|التربية/i.test(source + ' ' + link)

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
            items.push({
              cat: t.cat,
              catAr: t.catAr,
              source,
              sourceType: isOfficialSource(source, link) ? 'official' : 'third_party',
              confidence: isOfficialSource(source, link) ? 'high' : 'medium',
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

  res.status(200).json({ items, checkedAt: new Date().toISOString(), topicCount: TOPICS.length })
}
