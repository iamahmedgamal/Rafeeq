import { requireStaff } from './_auth.js'

const TOPICS = [
  { cat: 'رسوم', q: 'زيادة رسوم استخراج جواز السفر مصر' },
  { cat: 'رسوم', q: 'رسوم بطاقة الرقم القومي ورخصة القيادة الجديدة' },
  { cat: 'مواصلات', q: 'زيادة أسعار تذاكر المترو والقطار' }
]
const dec = s => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim()
const pick = (x, tag) => { const m = x.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`)); return m ? dec(m[1]) : '' }

export default async function handler(req, res) {
  const a = await requireStaff(req, 'services')
  if (!a.ok) return res.status(a.status).json({ error: a.error })
  const items = []
  await Promise.all(TOPICS.map(async t => {
    try {
      const r = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(t.q + ' when:30d')}&hl=ar&gl=EG&ceid=EG:ar`)
      const xml = await r.text()
      xml.split('<item>').slice(1, 6).forEach(x => items.push({ cat: t.cat, source: pick(x, 'source') || 'أخبار', title: pick(x, 'title'), link: pick(x, 'link') }))
    } catch {}
  }))
  res.status(200).json({ items, checkedAt: new Date().toISOString() })
}
