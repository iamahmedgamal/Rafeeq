// Generates static, indexable public pages (Arabic) into public/. Run: npm run seo
import { mkdirSync, writeFileSync } from 'node:fs'
import { BUILTIN } from '../src/data/services.js'

const ORIGIN = 'https://rafeeq-eg.vercel.app'
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const slug = s => String(s.id || '').replace(/[^a-zA-Z0-9-_]/g, '-')
const today = new Date().toISOString().slice(0, 10)

const css = `body{margin:0;font-family:Alexandria,Tahoma,sans-serif;background:#F4F7F6;color:#123F46;line-height:1.9}
main{max-width:760px;margin:0 auto;padding:24px 18px}a{color:#168B78;font-weight:700}
h1{font-size:26px;margin:.2em 0}h2{font-size:18px;margin-top:1.4em}li{margin:.3em 0}
.card{background:#fff;border:1px solid #dfe8e5;border-radius:18px;padding:16px;margin:12px 0}
.cta{display:inline-block;background:#168B78;color:#fff;border-radius:14px;padding:10px 22px;text-decoration:none}
.note{font-size:12px;color:#5b6b6e}nav{display:flex;gap:14px;flex-wrap:wrap;font-size:13px}`

function page({ path, title, desc, body }) {
  const url = `${ORIGIN}${path}`
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: title, description: desc, url, inLanguage: 'ar', isPartOf: { '@type': 'WebSite', name: 'رفيق', url: ORIGIN } })
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | رفيق</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:type" content="website"><meta property="og:locale" content="ar_EG">
<link rel="icon" href="/icon.svg"><style>${css}</style><script type="application/ld+json">${ld}</script></head><body><main>
<nav><a href="/">رفيق</a><a href="/services/">الخدمات الحكومية</a><a href="/transit/">المواصلات</a><a href="/schools/">المدارس</a><a href="/help/">مساعدة</a><a href="/about/">عن رفيق</a></nav>
${body}
<div class="card"><strong>حمّل تطبيق رفيق مجاناً</strong><p class="note">الخدمات الحكومية والمواصلات والمصحف وصحة الأسرة في تطبيق واحد.</p><a class="cta" href="/">حمّل التطبيق</a></div>
<p class="note">رفيق مبادرة مستقلة وغير رسمية ولا تمثل أي جهة حكومية. راجع المصدر الرسمي دائماً قبل أي إجراء.</p>
</main></body></html>`
}

function write(path, html) {
  const dir = `public${path}`
  mkdirSync(dir, { recursive: true })
  writeFileSync(`${dir}index.html`, html)
}

const urls = ['/']
const list = BUILTIN.filter(s => s && s.id && s.name)

for (const s of list) {
  const p = `/services/${slug(s)}/`
  const fees = (s.fees || []).map(f => `<li>${esc(f.label)}: ${esc(f.price)}</li>`).join('')
  const body = `<h1>${esc(s.name)}</h1>
<p>${esc(s.online || '')}</p>
<h2>الأوراق المطلوبة</h2><ul>${(s.docs || []).map(d => `<li>${esc(d)}</li>`).join('')}</ul>
<h2>الخطوات</h2><ol>${(s.steps || []).map(d => `<li>${esc(d)}</li>`).join('')}</ol>
${fees ? `<h2>الرسوم</h2><ul>${fees}</ul>` : ''}
${s.note ? `<p class="card">${esc(s.note)}</p>` : ''}
<p class="note">المصدر: ${esc(s.source || '')}${s.verifiedAt ? ` · آخر مراجعة: ${esc(s.verifiedAt)}` : ''}${s.link ? ` · <a href="${esc(s.link)}" rel="nofollow noopener">الموقع الرسمي</a>` : ''}</p>`
  write(p, page({ path: p, title: s.name, desc: `خطوات وأوراق ورسوم ${s.name} في مصر. ${s.online || ''}`.slice(0, 160), body }))
  urls.push(p)
}

write('/services/', page({
  path: '/services/', title: 'دليل الخدمات الحكومية في مصر',
  desc: 'خطوات وأوراق ورسوم أهم الخدمات الحكومية في مصر: البطاقة، جواز السفر، رخصة القيادة، الفيش، والمزيد.',
  body: `<h1>دليل الخدمات الحكومية في مصر</h1><ul>${list.map(s => `<li><a href="/services/${slug(s)}/">${esc(s.name)}</a></li>`).join('')}</ul>`
}))
urls.push('/services/')

const simple = [
  ['/transit/', 'دليل المواصلات في مصر', 'مترو القاهرة والقطار الكهربائي والمونوريل والأتوبيس الترددي والقطارات والسوبر جيت.', '<h1>دليل المواصلات في مصر</h1><p>احسب سعر التذكرة وأسرع مسار بين محطات المترو والقطار الكهربائي والمونوريل والأتوبيس الترددي، وتصفح القطارات والنقل بين المدن من داخل تطبيق رفيق.</p><p class="note">مصادر البيانات: الهيئة القومية للأنفاق، سكك حديد مصر، وتطبيق «اسلك».</p>'],
  ['/schools/', 'دليل المدارس في القاهرة والجيزة', 'ابحث عن مدارس القاهرة والجيزة وشروط التقديم والتحويل داخل تطبيق رفيق.', '<h1>دليل المدارس</h1><p>تصفح المدارس وشروط التقديم والتحويل حسب نوع المدرسة داخل تطبيق رفيق.</p><p class="note">مصدر جزء من البيانات: egyptschools.info.</p>'],
  ['/help/', 'مساعدة رفيق', 'أسئلة وإجابات عن استخدام تطبيق رفيق.', '<h1>مساعدة</h1><h2>هل التطبيق مجاني؟</h2><p>نعم، الخدمات الأساسية مجانية.</p><h2>هل مستندات الخزنة ترفع للإنترنت؟</h2><p>لا، تُحفظ مشفرة على جهازك.</p><h2>كيف أبلغ عن معلومة خاطئة؟</h2><p>من داخل التطبيق عبر «تواصل معنا».</p>'],
  ['/about/', 'عن رفيق', 'رفيق مبادرة مستقلة تجمع الخدمات الحكومية والمواصلات والعبادات وصحة الأسرة في تطبيق واحد.', '<h1>عن رفيق</h1><p>رفيق تطبيق مجاني يساعدك في الخدمات الحكومية والمواصلات والمصحف وصحة الأسرة. معاك في كل خطوة.</p>']
]
for (const [path, title, desc, body] of simple) { write(path, page({ path, title, desc, body })); urls.push(path) }

writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${ORIGIN}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`)
console.log('pages:', urls.length)
