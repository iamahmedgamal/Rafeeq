// Generates static, indexable public pages (Arabic) into public/. Run: npm run seo
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { BUILTIN } from '../src/data/services.js'
import { SCHOOLS } from '../src/data/schools.js'
import { arCount } from '../src/utils/arPlural.js'
import { countForms } from '../src/utils/arabicCount.js'
import { verifiedGuideFees } from '../src/site/settings.js'
import { feeStateOf, closestStateForNote } from '../src/utils/feeState.js'
import { isValidHttpsUrl } from '../src/utils/dataValidation.js'
import { SITE_ORIGIN } from '../src/site/siteOrigin.js'
import { arDate } from '../src/utils/dateFormat.js'
import { INSTAPAY, PAYPAL } from '../src/config.js'
import { keepWhole } from '../src/site/keepWhole.js'
import { toLatinDigits } from '../src/utils/fees.js'

// Canonical origin for every generated page, the sitemap and robots.txt.
const ORIGIN = SITE_ORIGIN
// Stable link to the newest release APK (GitHub redirects to the latest tag).
const APK_DOWNLOAD = 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/latest/download/rafeeq.apk'
// One numeral system per page: the fee rows are written in Latin digits, so a note or an address that
// arrives in Arabic-Indic digits (٦٨, ٧٥ شارع) is converted at render. App data is untouched.
const esc = s => toLatinDigits(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// A parenthesised breakdown - "(50 ك.و.س = 34 جنيهًا قبل الرسوم)" - is one quantity, and the page sets
// overflow-wrap:anywhere, so left alone it breaks in the middle of the arithmetic. Keep it on one line
// while it still fits the column; see src/site/keepWhole.js for the width guard and the measurement
// that put it there.
const slug = s => String(s.id || '').replace(/[^a-zA-Z0-9-_]/g, '-')

const css = `body{margin:0;font-family:Alexandria,Tahoma,sans-serif;background:#F4F7F6;color:#123F46;line-height:1.9;overflow-wrap:anywhere}
main{max-width:760px;margin:0 auto;padding:24px 18px}a{color:#0F766E;font-weight:700}nav a{display:inline-block;padding:6px 0}
h1{font-size:26px;margin:.2em 0}h2{font-size:18px;margin-top:1.4em}li{margin:.3em 0}
.card{background:#fff;border:1px solid #B9CCC6;border-radius:18px;padding:16px;margin:12px 0}
.cta{display:inline-block;background:#0F766E;color:#fff;border-radius:14px;padding:10px 22px;text-decoration:none}
.note{font-size:12px;color:#5b6b6e}.fees li{margin:.45em 0}.fee-state{margin:.15em 0 0;font-size:12px;line-height:1.7;color:#5b6b6e}.fee-badge{display:inline-block;background:#eef2f1;border:1px solid #d7e2df;border-radius:6px;padding:0 .35em;font-weight:700;color:#33544f}nav{display:flex;gap:14px;flex-wrap:wrap;font-size:14px}
.svc-filter{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #7C8F8C;border-radius:12px;font:inherit;background:Canvas;color:CanvasText;margin:0 0 12px}`
// A 19px link in a 30px row is not a tap target. On a phone every service row is 44px tall.
const TAP_CSS=`@media (max-width:640px){li>a{display:inline-block;min-height:44px;padding:.55rem 0;box-sizing:border-box}}`


// The push says what the app adds that the page cannot, in one sentence, then the button. Every page
// carries it, and it closes the page: after the source line and after the disclaimer, never between the
// numbers and the line that vouches for them. A card wedged there breaks the one association the site
// is built on, and a download card above the answer reads as an ad on a government service page.
// Only claims the shipped app delivers today (checked against the released APK v2.10.56):
// the service data and every other service ship inside the APK, so they work with no connection.
// The sentence stays fixed rather than growing: the steps truncation that once kept "the complete
// steps" out of it is fixed in 2.10.56 (the list now renders whole), but the offices directory is
// still partial - 19 service ids (8 civil, 8 traffic, 3 tax; courts excluded), no phone numbers at
// all for passport or traffic offices - so the line keeps to what every service page can promise.
const PUSH_SERVICE = 'في التطبيق باقي الخدمات، وبيشتغل من غير إنترنت.'
const installPush = line => `<div class="card"><strong>حمّل تطبيق رفيق مجاناً</strong><p>${line}</p><a class="cta" href="${APK_DOWNLOAD}" rel="noopener">حمّل التطبيق</a></div>`

function page({ path, title, desc, body, push }) {
  const url = `${ORIGIN}${path}`
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: toLatinDigits(title), description: toLatinDigits(desc), url, inLanguage: 'ar', isPartOf: { '@type': 'WebSite', name: 'رفيق', url: ORIGIN } }).replace(/</g, '\\u003c')
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | رفيق</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:type" content="website"><meta property="og:locale" content="ar_EG"><meta property="og:image" content="${ORIGIN}/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${ORIGIN}/og.jpg">
<link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/site-motion.css"><style>${css}${TAP_CSS}</style><script type="application/ld+json">${ld}</script></head><body><main>
<nav><a href="/">رفيق</a><a href="/services/">الخدمات الحكومية</a><a href="/transit/">المواصلات</a><a href="/schools/">المدارس</a><a href="/help/">مساعدة</a><a href="/about/">عن رفيق</a></nav>
${body}
<p class="note">رفيق تطبيق مصري مستقل وغير رسمي ولا يمثل أي جهة حكومية. راجع المصدر الرسمي دائماً قبل أي إجراء.</p>
${push === null ? '' : (push || installPush(PUSH_SERVICE))}
</main><script src="/site-motion.js" defer></script></body></html>`
}

// A day the reader sees is written in words: «9 ديسمبر 2026», not 09/12/2026 and not 2026-12-09. The machine
// shapes stay where a machine reads them: JSON-LD, attributes (href, content, datetime) and the sitemap keep their
// ISO form. A date that is part of a URL path («…/Pages/2025-11-30.aspx») is not a day the reader reads either, so
// the two patterns refuse a match that sits inside a longer word or path.
const DAY_DMY = /(?<![\d/])(\d{1,2})\/(\d{1,2})\/((?:19|20)\d{2})(?![\d/])/g
const DAY_ISO = /(?<![\w/.-])((?:19|20)\d{2})-(\d{2})-(\d{2})(?![\w/.-])/g
// A URL printed as visible text is a Latin run inside an Arabic sentence, and a dotted host reads right-to-left: the
// dots and the path can land in the wrong place. So a printed URL is wrapped in bdi dir="ltr", the same treatment a
// coordinate pair gets. Narrow on purpose, the same rule the generated-pages test uses to mask URLs: a token with a
// scheme and a host, or a path ending in a real file extension. A bare word is not touched. Script blocks and URLs
// already inside a bdi are masked first, so nothing is wrapped twice and no JSON-LD is broken.
// A bare host printed in running Arabic text breaks the line the same way a full URL does, so it is wrapped too. It is
// matched on its own rather than by widening URL_TEXT, and a token whose last label is a file extension is skipped, so
// an asset path like alexandria-arabic-400-normal-*.woff2 in the licences page is not treated as a host. A version
// string (0.383.0) cannot match because its last label is not letters.
const HOST_TEXT = /(?<![\w@/.-])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+([a-z]{2,6})(?![\w-])/gi
const FILE_EXT = new Set(['js','css','png','jpg','jpeg','svg','webp','gif','ico','woff','woff2','ttf','otf','pdf','html','htm','json','xml','txt','map','mp4','mp3','webmanifest','avif','heic'])
const hostInBdi = text => text.replace(HOST_TEXT, (token, tld) => FILE_EXT.has(tld.toLowerCase()) ? token : '<bdi dir="ltr">' + token + '</bdi>')
const URL_TEXT = /(?<![\w/.-])(?:[a-z][a-z0-9+.-]*:\/\/[^\s<>"'،؛]+|[^\s<>"'،؛]*\/[^\s<>"'،؛]*\.(?:html?|aspx?|php\d?|jsp|pdf|json|xml|txt|shtml))(?![\w/-])/gi
function urlsInBdi(html) {
  const held = []
  // style and title are raw-text elements: a <bdi> written inside either is literal text, not markup (2026-12-09:
  // the bare-host pass wrapped the CSS selector h2.sec inside <style> on official-sources-play.html).
  const masked = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<title[\s\S]*?<\/title>|<bdi dir="ltr">[\s\S]*?<\/bdi>/g, m => { held.push(m); return '\u0000' + (held.length - 1) + '\u0000' })
  const wrapped = masked.replace(/>([^<]+)</g, (m, text) => '>' + hostInBdi(text.replace(URL_TEXT, u => '<bdi dir="ltr">' + u + '</bdi>')) + '<')
  return wrapped.replace(/\u0000(\d+)\u0000/g, (m, i) => held[+i])
}

function datesInWords(html) {
  const scripts = []
  const held = html.replace(/<script[\s\S]*?<\/script>/gi, m => { scripts.push(m); return `\u0000${scripts.length - 1}\u0000` })
  const words = held.replace(/>([^<]+)</g, (m, text) => '>' + text
    .replace(DAY_DMY, (d, a, b, y) => arDate(`${y}-${b.padStart(2, '0')}-${a.padStart(2, '0')}`))
    .replace(DAY_ISO, d => arDate(d)) + '<')
  return words.replace(/\u0000(\d+)\u0000/g, (m, i) => scripts[+i])
}

function write(path, html) {
  const dir = `public${path}`
  mkdirSync(dir, { recursive: true })
  writeFileSync(`${dir}index.html`, urlsInBdi(datesInWords(html)))
}

const urls = ['/']
const list = BUILTIN.filter(s => s && s.id && s.name)

const reviewDate = s => s.checkedAt || s.verifiedAt || s.legacyVerifiedAt || ''
// A date the record states as a fact rather than as the day we read the page: the day the ministry
// statement was issued, the day a trial window opened, or the day a set of rates or steps was read.
// It gets its own line so it cannot drift from a field, and so the prose does not have to carry it.
const dateFacts = s => {
  const parts = [
    s.sourceDate ? `البيان الرسمي صادر في ${esc(arDate(s.sourceDate))}` : '',
    s.effectiveFrom ? `ساري من ${esc(arDate(s.effectiveFrom))}` : '',
    s.ratesAsOf ? `نسب الاشتراك دي قرأناها في ${esc(arDate(s.ratesAsOf))}` : '',
    s.stepsAsOf ? `خطوات التسجيل دي قرأناها في ${esc(arDate(s.stepsAsOf))}` : ''
  ].filter(Boolean)
  return parts.length ? `\n<p class="note">${parts.join(' · ')}</p>` : ''
}

// The fees slot states only what the page can stand behind, and never prints "we show no numbers" above
// numbers it does show. Two cases, in order: a fee the source publishes row by row; then the published
// figures with the reference they came from. Rows win over feesLine: a single summary sentence prints a
// figure with nothing to open, which is the one thing this slot exists to prevent. feesLine survives only
// on pages with no publishable row, where it is the only thing there is, and a page with neither keeps the
// sentence that says so.
const publishedFeeRows = s => (Array.isArray(s.fees) ? s.fees : []).filter(f => f && (f.state === 'current' || f.state === 'undated') && String(f.label || '').trim() && String(f.price || '').trim())

// A page whose fees slot already prints the source, the read date and the link does not need the
// footer to say the same thing a third time; a page whose fees slot carries no provenance keeps it.
function feesSectionStatesSource(s) {
  return !verifiedGuideFees(s).length && publishedFeeRows(s).length > 0
}

function feesSection(s) {
  const verified = verifiedGuideFees(s)
  if (verified.length) return `<h2>رسوم لها دليل مستقل</h2><ul>${verified.map(f => `<li>${esc(f.label)}: ${keepWhole(f.price)} · <a href="${esc(f.sourceUrl)}" rel="nofollow noopener">مصدر الرسم</a> · ${esc(f.sourceDate)}</li>`).join('')}</ul>`
  const all = Array.isArray(s.fees) ? s.fees : []
  const rows = publishedFeeRows(s)
  const line = String(s.feesLine || '').trim()
  if (!rows.length && line) return `<h2>الرسوم</h2><p>${esc(line)}</p>`
  // A page with no publishable row must not read as "we have nothing": when the app carries figures from a press
  // report, this page says that, with the report's date, instead of disclaiming the work. The number itself stays
  // off the public page, because a press figure printed here would read as a tariff.
  const press = all.filter(f => f && String(f.price || '').trim() && (f.state === 'reported' || f.state === 'unofficial' || f.sourceKind === 'news'))
  if (!rows.length && press.length) {
    const dates = [...new Set(press.map(f => String(f.sourceDate || '').trim()).filter(Boolean))].sort()
    const when = dates.length ? ` بتاريخ ${dates.map(d=>arDate(d)).join(' و')}` : ''
    return `<h2>الرسوم</h2><p>مفيش أرقام رسمية منشورة على صفحة الجهة. اللي في التطبيق أرقام من تقرير صحفي${when}، ومكتوب عليها إنها غير رسمية، ومش بنعرضها هنا كتعريفة. راجع الجهة الرسمية قبل الدفع.</p>`
  }
  if (!rows.length) return '<h2>الرسوم</h2><p>مفيش تعريفة رسمية منشورة على صفحة الجهة، وملناش نعرض أرقام المرجع القديم كأنها أسعار حالية؛ راجع الجهة الرسمية قبل الدفع.</p>'
  // A row can name the page it was read from. When it does, that page is the one the slot links and the one the
  // read date belongs to: the record's own review date can be older than the reading of the fee page.
  const feeSource = rows.map(f => String((f && f.source) || '')).find(u => isValidHttpsUrl(u)) || ''
  const date = s.feesReadAt || reviewDate(s)
  const linkUrl = feeSource || s.sourceUrl || s.link
  const sourceLink = isValidHttpsUrl(linkUrl) ? ` · <a href="${esc(linkUrl)}" rel="nofollow noopener">افتح المصدر</a>` : ''
  // The source line closes the list instead of opening it: a citation placed above the claim has nothing
  // to attach to, and in the small grey note style it reads as a condition on the section. It also says
  // «قرأناه في», not «مسجلة في»: a reader hears the second as "the page was saved that day".
  const readOn = date ? `، قرأناه في ${esc(arDate(date))}` : ''
  const basisText = String(s.feesBasis || '').trim()
  const authority = String(s.source || '').split(':')[0].trim() || String(s.source || '').trim()
  const feeHost = (() => { try { return feeSource ? ` (${new URL(feeSource).host})` : '' } catch { return '' } })()
  const provenance = feeSource
    ? `<p class="note">الأرقام دي من صفحة الجهة الرسمية${esc(feeHost)}${readOn}${sourceLink}</p>`
    : basisText && rows.every(f => f.state === 'current')
      ? `<p class="note">الأرقام دي من ${esc(basisText)} على موقع ${esc(authority)}${readOn}${sourceLink}</p>`
      : `<p class="note">الأرقام دي من صفحة ${esc(String(s.source || '').trim())}${readOn}${sourceLink}</p>`
  // The state belongs to the row, not to the section (Main, 13 Dec). One note over the whole list is how a dated
  // read, a confirmed absence and a page we could not open turned into the same sentence, and how a row with no
  // number ended up inside a note telling the reader to ask the authority about it. Every row now carries its own
  // badge and its own sentence, priced or not, from the same map the app draws.
  //
  // The 10 Dec note block folds into that: a row that carries a sentence instead of a figure (kerosene) keeps its
  // sentence as the row's own line, and takes the closest of the five badges rather than a sixth one.
  const readAt = /^\d{4}-\d{2}-\d{2}/.test(String(date || '')) ? String(date).slice(0, 10) : ''
  const asRow = f => {
    const note = String(f.verdictText || f.note || '').trim()
    if (!f || String(f.price || '').trim() || !note) return f
    return { ...f, state: f.state || closestStateForNote(note), verdictText: note }
  }
  const rowState = f => {
    const st = feeStateOf(f, { readAt })
    return st ? `<p class="fee-state"><span class="fee-badge">${esc(st.badge)}</span> ${esc(st.line)}</p>` : ''
  }
  const items = all
    .map(asRow)
    .filter(f => f && String(f.label || '').trim() && (String(f.price || '').trim() || feeStateOf(f, { readAt })))
    .map(f => {
      const price = String(f.price || '').trim()
      return `<li>${esc(f.label)}${price ? ': ' + keepWhole(f.price) : ''}${rowState(f)}</li>`
    })
  return `<h2>الرسوم</h2><ul>${items.join('')}</ul>${provenance}`
}

for (const s of list) {
  const p = `/services/${slug(s)}/`
  const feesHasSource = feesSectionStatesSource(s)
  const body = `<h1>${esc(s.name)}</h1>
<p class="note">آخر مراجعة: ${reviewDate(s) ? esc(arDate(reviewDate(s))) : 'مش مسجلة على الصفحة دي'}</p>${dateFacts(s)}
${s.online ? `<p>${esc(s.online)}</p>` : ''}
${(s.docs || []).length ? `<h2>الأوراق المطلوبة</h2><ul>${(s.docs || []).map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : `<p>لم تُدرج الجهة الأوراق المطلوبة في صفحتها العامة، راجع الخدمة على مصر الرقمية.</p>`}
${(s.steps || []).length ? `<h2>الخطوات</h2><ol>${(s.steps || []).map(d => `<li>${esc(d)}</li>`).join('')}</ol>` : `<p>لم تُدرج الجهة الخطوات في صفحتها العامة، راجع الخدمة على مصر الرقمية.</p>`}
${feesSection(s)}
<p class="card"><strong>مرجع أولي، مش تأكيد حالي:</strong> بعض الأوراق والخطوات من بيانات قديمة أو جزئية. تأكد من الجهة المختصة قبل تجهيز الأوراق أو دفع أي مبلغ. تاريخ إنشاء الصفحة مش تاريخ تحقق جديد من كل بند.</p>
${s.note ? `<p class="card"><strong>ملاحظة الخدمة:</strong> ${esc(s.note)}</p>` : ''}
${feesHasSource ? '' : `<p class="note">المصدر: ${esc(s.source || '')}${s.checkedAt || s.verifiedAt ? ` · الأرقام اللي جوه المرجع ممكن تكون أقدم من تاريخ المراجعة اللي فوق` : ''}${isValidHttpsUrl(s.sourceUrl || s.link) ? ` · <a href="${esc(s.sourceUrl || s.link)}" rel="nofollow noopener">افتح المصدر</a>` : ''}</p>`}`
  write(p, page({ path: p, title: s.name, desc: `مرجع أولي لأوراق وخطوات ${s.name} في مصر. تأكد من المتطلبات والرسوم من الجهة المختصة قبل أي إجراء.`.slice(0, 160), body }))
  urls.push(p)
}

// /services/ is an intro/download page, not a searchable directory: the website introduces the
// app and sends people to install it, and the services themselves live inside the app. The page
// is emitted verbatim here so public/services/index.html and this generator cannot drift apart
// (check:generated compares the two byte for byte).
const SERVICES_INTRO = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>خلّص ورقك في رفيق | رفيق</title><meta name="description" content="رفيق بيجمع لك الورق المطلوب وخطوات كل خدمة ورسومها وأقرب مكتب، جوه التطبيق. حمّل رفيق وخلّص ورقك من غير لف.">
<link rel="canonical" href="https://rafeeq-eg.pages.dev/services/">
<meta property="og:title" content="خلّص ورقك في رفيق"><meta property="og:description" content="الورق المطلوب والخطوات والرسوم وأقرب مكتب، في تطبيق رفيق."><meta property="og:url" content="https://rafeeq-eg.pages.dev/services/"><meta property="og:type" content="website"><meta property="og:locale" content="ar_EG"><meta property="og:image" content="https://rafeeq-eg.pages.dev/og.jpg">
<link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/privacy-style.css"><link rel="stylesheet" href="/site-motion.css"></head>
<body><main><header class="site-nav"><div class="site-nav-inner"><a class="site-nav-logo" href="/"><img src="/icon.svg" width="30" height="30" alt=""><span>رفيق</span></a><nav class="site-nav-links" aria-label="أقسام الموقع"><a href="/">الرئيسية</a><a href="/install">تثبيت التطبيق</a></nav></div></header>
<h1>خلّص ورقك من غير لف</h1>
<p>قبل ما تنزل من البيت، رفيق بيقولك الورق المطلوب لكل خدمة، والخطوات بالترتيب، والرسوم، وأقرب مكتب ليك على الخريطة. كل ده جوه التطبيق، محدّث ومترتب، عشان مشوارك يخلص من أول مرة.</p>
<section><h2>إيه اللي هتلاقيه في التطبيق</h2><ul>
<li>قائمة بالمطلوب لكل خدمة، تعلّم على اللي جهزته.</li>
<li>الخطوات والرسوم ومصادرها وتواريخ مراجعتها حيث تتوفر.</li>
<li>أقرب مكتب ليك، وازاي توصله.</li>
<li>تنبيهات لمواعيد تجديد ورقك قبل ما ينتهي.</li>
</ul></section>
<p><a class="btn" href="/install">حمّل رفيق</a></p>
<p>محتاج أندرويد 7 أو أحدث. الأقسام الأساسية مجانية، وشغال من غير حساب.</p>
<img class="shot" src="/landing/screens/waraq.svg" width="780" height="1688" alt="شاشة خلّص ورقك في تطبيق رفيق">
<footer class="site-footer"><nav aria-label="صفحات الموقع"><a href="/">الرئيسية</a><a href="/install">تثبيت التطبيق</a><a href="/privacy">سياسة الخصوصية</a><a href="/terms.html">شروط الاستخدام</a><a href="/delete-account">حذف الحساب</a></nav><p>© رفيق — معاك في كل خطوة</p></footer>
<script src="/site-motion.js" defer></script></main></body></html>
`
write('/services/', SERVICES_INTRO)
urls.push('/services/')

// The About credit line and its link come from src/data/licences.json, so the page
// and the licences page cannot drift apart.
const licencesAbout = JSON.parse(readFileSync(new URL('../src/data/licences.json', import.meta.url), 'utf8')).about

// ---------- schools by governorate ----------
// 8 Dec, Ahmed: the schools page listed nothing. The 64 rows carry an area string that is not uniform — some name
// the governorate and the district after a middot, some name only a district — so this table folds the ones that
// name no governorate and everything else splits on the middot. A wrong fold puts a school on the wrong page, so
// the table is the only place that decides a page and it is short enough to read.
const AREA_GOV = {
  '6 أكتوبر / طريق الواحات': 'الجيزة',
  'أسوان الجديدة': 'أسوان',
  'الأقصر (طيبة الجديدة)': 'الأقصر',
  'الأندلس (القاهرة الجديدة)': 'القاهرة',
  'التجمع الأول / البنفسج': 'القاهرة',
  'التجمع الخامس': 'القاهرة',
  'القاهرة الجديدة / التجمع الثالث': 'القاهرة',
  'القاهرة الجديدة / التجمع الخامس': 'القاهرة',
  'المريوطية / الهرم': 'الجيزة',
  'المعادي': 'القاهرة',
  'المعادي / دجلة': 'القاهرة',
  'المعادي الجديدة / زهراء المعادي': 'القاهرة',
  'الياسمين (القاهرة الجديدة)': 'القاهرة',
  'حدائق أكتوبر / 6 أكتوبر': 'الجيزة',
}
// The address of a governorate page. A governorate with no slug here throws instead of getting a made-up URL.
const GOV_SLUG = {
  'القاهرة': 'cairo', 'الجيزة': 'giza', 'الإسكندرية': 'alexandria', 'الشرقية': 'sharqia',
  'الدقهلية': 'daqahlia', 'دمياط': 'damietta', 'المنوفية': 'menoufia', 'الإسماعيلية': 'ismailia',
  'أسوان': 'aswan', 'مرسى مطروح': 'matrouh', 'كفر الشيخ': 'kafr-elsheikh', 'قنا': 'qena',
  'سوهاج': 'sohag', 'جنوب سيناء': 'south-sinai', 'بورسعيد': 'portsaid', 'المنيا': 'minya',
  'الفيوم': 'fayoum', 'أسيوط': 'assiut', 'الأقصر': 'luxor', 'البحيرة': 'beheira',
  'السويس': 'suez', 'الغربية': 'gharbia', 'القليوبية': 'qalyubia', 'بني سويف': 'beni-suef',
  'الوادي الجديد': 'new-valley',
  'شمال سيناء': 'north-sinai', 'البحر الأحمر': 'red-sea',
}
const SCHOOL_FORMS = countForms({ one: 'مدرسة واحدة', two: 'مدرستان', few: 'مدارس', many: 'مدرسة' })
// A governorate written short in the data folds into the page that already exists for it.
const GOV_ALIAS = { 'مطروح': 'مرسى مطروح' }
const GOV_NAMES = Object.keys(GOV_SLUG).sort((a, b) => b.length - a.length)
// A governorate named inside a longer area string still wins: دمياط الجديدة is دمياط, أسوان الجديدة is أسوان.
const govOf = area => {
  const text = String(area || '').trim()
  if (AREA_GOV[text]) return AREA_GOV[text]
  const head = text.split('·')[0].trim()
  if (GOV_SLUG[head]) return head
  if (GOV_ALIAS[head]) return GOV_ALIAS[head]
  const named = GOV_NAMES.find(g => head.startsWith(g)) || GOV_NAMES.find(g => text.includes(g))
  return named || head
}
const slugOf = gov => {
  const slug = GOV_SLUG[gov]
  if (!slug) throw new Error('no slug for governorate: ' + gov)
  return slug
}
const govGroups = (() => {
  const groups = new Map()
  for (const s of SCHOOLS) {
    const gov = govOf(s.area)
    if (!groups.has(gov)) groups.set(gov, [])
    groups.get(gov).push(s)
  }
  return [...groups.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'ar'))
})()

const schoolsIndexSection = () => '<h2>المدارس حسب المحافظة</h2>'
  + '<p>الدليل مقسوم على صفحات بحسب المحافظة. كل صف على صفحته بيقول مصدره وتاريخ آخر مراجعة ليه، واللي لسه محتاج تأكيد مكتوب إنه كده.</p><ul>'
  + govGroups.map(([gov, rows]) => `<li><a href="/schools/${slugOf(gov)}/">مدارس ${esc(gov)}</a> — ${esc(arCount(rows.length, SCHOOL_FORMS))}</li>`).join('')
  + '</ul>'

const hostOf = u => { try { return new URL(u).host.replace(/^www\./, '') } catch { return '' } }
// A phone number is something a person dials, so it is grouped the way a person writes it: 011 5800 0294 for a
// mobile written locally, 02 2472 3271 for a Cairo landline, +20 111 572 6764 when the data holds it with the
// country code. The digits never change: no zero is added and none is dropped, and only spaces are inserted. A
// shape this does not recognise prints exactly as the data holds it, because a guessed grouping is worse than none
// (15-digit strings, numbers carrying direction marks, a hotline like 16789). Grouping happens here, in the
// generator, so the page carries the readable form and CSS has nothing to do with it.
function phoneInWords(value) {
  const raw = String(value ?? '')
  if (raw !== raw.trim() || /[^\d+]/.test(raw)) return raw
  let m
  if ((m = /^(01\d)(\d{4})(\d{4})$/.exec(raw))) return `${m[1]} ${m[2]} ${m[3]}`
  if ((m = /^(0\d)(\d{4})(\d{4})$/.exec(raw))) return `${m[1]} ${m[2]} ${m[3]}`
  if ((m = /^\+20(1\d{2})(\d{3})(\d{4})$/.exec(raw))) return `+20 ${m[1]} ${m[2]} ${m[3]}`
  if ((m = /^\+20([2-9])(\d{4})(\d{4})$/.exec(raw))) return `+20 ${m[1]} ${m[2]} ${m[3]}`
  return raw
}
// A row prints only the fields it has. The source and the review date are on every row: a row that cannot name
// where it came from says so, rather than reading like a checked fact.
const schoolRow = (s, shared) => {
  const meta = [s.type, s.area].filter(Boolean).map(esc).join(' · ')
  // A row that can name the page it came from must say so, even when that page has no https address: an official
  // source that renders as «مصدر مش منشور» reads like an unverified value, which is the opposite of what it is
  // (Main, 13 Dec). sourceLabel carries that name; the https rule still decides only what becomes a tappable link.
  // A source shared by many rows is printed once under the list instead of on every row (Main, 13 Dec): the row
  // still names the host it rests on, and the link is one line below, so nothing is lost and nothing repeats 16 times.
  const src = isValidHttpsUrl(s.sourceUrl)
    ? (shared && shared.has(s.sourceUrl)
      ? `<bdi dir="ltr">${esc(hostOf(s.sourceUrl))}</bdi>`
      : `<a href="${esc(s.sourceUrl)}" rel="nofollow noopener"><bdi dir="ltr">${esc(hostOf(s.sourceUrl))}</bdi></a>`)
    : (s.sourceLabel ? esc(s.sourceLabel) : 'مصدر مش منشور')
  return `<article><h2>${esc(s.name)}</h2>`
    + (meta ? `<p class="note">${meta}</p>` : '')
    + (s.address ? `<p>${esc(s.address)}</p>` : '')
    + (s.fees ? `<p>${esc(s.fees)}</p>` : '')
    + (s.phone ? `<p class="note">الهاتف: <bdi dir="ltr">${esc(phoneInWords(s.phone))}</bdi></p>` : '')
    // A row the authority lists without a phone or an address says which one is missing, rather than looking like a
    // row we failed to fill (Main, 13 Dec: nothing invented, and nothing missing silently).
    + (s.detailsNote ? `<p class="note">${esc(s.detailsNote)}</p>` : '')
    + `<p class="note">المصدر: ${src}${s.checkedAt ? ' · آخر مراجعة: ' + esc(arDate(s.checkedAt)) : ' · تاريخ المراجعة مش مسجل'}</p></article>`
}

const simple = [
  ['/transit/', 'دليل المواصلات داخل تطبيق رفيق', 'مترو القاهرة والقطار الكهربائي والمونوريل والأتوبيس الترددي والقطارات والسوبر جيت.', '<h1>دليل المواصلات داخل تطبيق رفيق</h1><p>تصفح أدلة المترو والقطار الكهربائي والمونوريل والأتوبيس الترددي، وقراءات قطارات مرتبطة بتاريخها داخل تطبيق رفيق. التغطية والمواعيد والأسعار مش كلها متحققة أو لحظية؛ راجع المشغل قبل السفر.</p>'
    + '<h2>القسم بيغطي إيه</h2><ul><li>مترو القاهرة: الخطوط ومسار كل خط والمحطات.</li><li>القطار الكهربائي الخفيف (LRT) والمونوريل.</li><li>الأتوبيس الترددي (BRT) والقطارات والسوبر جيت.</li></ul>'
    + '<h2>تقدر تعمل إيه</h2><p>تفتح الخط اللي بتركبه وتشوف مساره ومحطاته بالترتيب، وتقرا قراءات القطارات المرتبطة بتاريخها، ولو للخط مشغل رسمي تلاقي اللينك بتاعه في مكانه جوه الشاشة.</p>'
    + '<h2>حدود البيانات</h2><p>المواعيد والأسعار بتتغير، والتغطية مش كاملة: فيه خطوط ومحطات ليها مصادر متحققة وأخرى لسه محتاجة تأكيد، وده مكتوب في مكانه. راجع المشغل قبل السفر، ومصادر القسم وتواريخ مراجعتها في <a href="/official-sources">صفحة المصادر</a>.</p>'
    + '<p class="note">مصادر وروابط المراجعة وحدود التحقق موجودة في الشاشات ذات الصلة داخل التطبيق.</p>'],
  ['/schools/', 'دليل المدارس داخل تطبيق رفيق', 'دليل المدارس داخل تطبيق رفيق: أنواع المدارس ومراحلها، وشروط التقديم والتحويل، وبوابة التقديم الرسمية، ومصدر كل حقل وتاريخ مراجعته. راجع المدرسة قبل التقديم.', '<h1>دليل المدارس</h1><p>تصفح دليل المدارس وبوابات التقديم داخل تطبيق رفيق. بعض الحقول لها مصدر مستقل وبعضها لسه محتاج تأكيد، ومش كل مدرسة لها هاتف أو موقع دقيق متحقق.</p>'
    + '<h2>القسم بيغطي إيه</h2><ul><li>دليل مدارس بأنواعها ومراحلها.</li><li>شروط التقديم والتحويل.</li><li>بوابة التقديم الرسمية اللي بتفتحها، حيث تكون متاحة.</li></ul>'
    + '<h2>تقدر تعمل إيه</h2><p>تدور على مدرسة، وتشوف شروط التقديم والتحويل المكتوبة عنها، وتفتح بوابة التقديم لو موجودة، وتقرا مصدر كل حقل وتاريخ مراجعته قبل ما تعتمد عليه.</p>'
    + '<h2>حدود البيانات</h2><p>الدليل مش سجل رسمي شامل، ومش كل مدرسة لها هاتف أو موقع متحقق، وبعض الشروط بتتغير كل سنة. اتأكد من المدرسة أو من البوابة الرسمية قبل التقديم، والمصادر وتواريخ المراجعة في <a href="/official-sources">صفحة المصادر</a>.</p>'
    + '<p class="note">المصادر تشمل صفحات رسمية وأدلة مرجعية. المصدر والتاريخ وحدود كل حقل موضحين حيث تتوفر الأدلة.</p>'
    + schoolsIndexSection()],
  ['/help/', 'مساعدة رفيق', 'أسئلة وإجابات عن تطبيق رفيق: التثبيت والتحديث، الخدمات والرسوم، المواصلات والمدارس، والخصوصية وحذف الحساب.', '<h1>مساعدة</h1><h2>هل التطبيق مجاني؟</h2><p>نعم، الخدمات الأساسية مجانية، وPro اختياري وحدود مزاياه موضحة داخل التطبيق.</p><h2>هل مستندات الخزنة ترفع للإنترنت؟</h2><p>لا، صور المستندات تبقى على جهازك. التشفير مرتبط بتفعيل قفل الخزنة برقم سري؛ بعض الملفات القديمة غير المقفلة قد تكون محفوظة من غير تشفير.</p><h2>كيف أبلغ عن معلومة خاطئة؟</h2><p>من داخل التطبيق عبر «تواصل معنا».</p>'
    + '<h2>هل رفيق تطبيق حكومي؟</h2><p>لأ. رفيق تطبيق مصري مستقل ومش تابع لأي جهة حكومية. المصادر وتواريخ المراجعة بتظهر حيث تتوفر، وفيه بيانات لسه محتاجة تحقق، فاتأكد من المصدر الرسمي قبل أي إجراء.</p>'
    + '<h2>أنزّله إزاي على أندرويد؟</h2><p>اضغط «حمّل التطبيق»، افتح الملف بعد ما يخلص، ولو الموبايل سألك اسمح بالتثبيت من المتصفح، وبعدين «تثبيت». التحديثات الجاية بتوصلك من جوه التطبيق، والخطوات بالتفصيل في <a href="/install">صفحة التثبيت</a>.</p>'
    + '<h2>بيشتغل من غير نت؟</h2><p>صفحات المصحف المحفوظة والخزنة متاحين من غير نت. المساعد الذكي وتحديث الأسعار محتاجين نت.</p>'
    + '<h2>بياناتي في أمان؟</h2><p>صور الخزنة بتتحفظ على جهازك ومش بتترفع. محادثات المساعد بتتحفظ، فمتكتبش فيها بيانات حساسة. تقدر تحذف حسابك من التطبيق، وسجلات المعاملات والتدقيق ليها استثناءات موضحة في <a href="/privacy">سياسة الخصوصية</a>.</p>'
    + '<p><a href="/privacy">الخصوصية</a> · <a href="/delete-account">حذف الحساب وحدوده</a> · <a href="/install">خطوات التثبيت</a></p>'],
  ['/about/', 'عن رفيق', 'رفيق تطبيق مصري مستقل يجمع الخدمات الحكومية والمواصلات والعبادات في مكان واحد.', '<h1>عن رفيق</h1><p>رفيق تطبيق مجاني يساعدك في الخدمات الحكومية والمواصلات والمصحف. معاك في كل خطوة.</p>'
    + '<h2>رفيق فيه إيه</h2><ul><li><a href="/services/">الخدمات الحكومية</a>: ورق المصالح وخطواتها ورسومها، ولكل خدمة صفحة بمصادرها.</li><li><a href="/transit/">المواصلات</a>: المترو والقطار الكهربائي والمونوريل والأتوبيس الترددي والقطارات.</li><li><a href="/schools/">المدارس</a>: دليل المدارس وشروط التقديم والتحويل.</li></ul><p>وفي التطبيق كمان المصحف أوفلاين ومواقيت الصلاة والخزنة المحلية.</p>'
    + '<h2>مين بيقف وراه</h2><p>رفيق تطبيق مصري مستقل، مش تابع لأي جهة حكومية ومش بيمثلها. الخدمات الأساسية مجانية، وفيه Pro اختياري حدوده موضحة جوه التطبيق.</p>'
    + '<h2>البيانات منين</h2><p>كل حقل له مصدر وتاريخ مراجعة حيث تتوفر الأدلة، واللي لسه محتاج تأكيد مكتوب إنه كده. المصادر كلها في <a href="/official-sources">صفحة المصادر</a>، والتراخيص والنسب في <a href="' + licencesAbout.page + '/">صفحة التراخيص</a>.</p>'
    + '<h2>لو لقيت حاجة غلط</h2><p>من داخل التطبيق عبر «تواصل معنا»، أو من <a href="/help/">صفحة المساعدة</a>.</p>']
]
for (const [path, title, desc, body] of simple) { write(path, page({ path, title, desc, body })); urls.push(path) }
// Support lives on its own page, linked from the landing footer and nowhere else: the landing should not ask a
// stranger for money on the same screen that asks them to sideload an APK. The page carries no install push card.
write('/support/', page({
  path: '/support/',
  title: 'ادعم رفيق',
  desc: 'دعم رفيق اختياري: طرق الدعم المتاحة عبر إنستاباي وباي بال، وإنفاقك مش شرط لاستخدام التطبيق ولا بيفتح ميزات.',
  body: '<h1>ادعم رفيق</h1>'
    + '<p>رفيق مجاني وبيفضل مجاني للكل. لو ساعدك، دعمك بيخلّينا نكمّل ونضيف أكتر. الدعم اختياري تمامًا، والتطبيق شغال بالكامل من غيره.</p>'
    + `<p style="display:flex;gap:12px;flex-wrap:wrap;margin:20px 0"><a class="cta" href="${esc(INSTAPAY)}" rel="noopener">إنستاباي</a><a class="cta" href="${esc(PAYPAL)}" rel="noopener">باي بال</a></p>`
    + '<p class="note">اللينكات بتفتح بره الموقع في تطبيق الدفع بتاعك. رفيق مش بياخد بيانات دفع ومش بيحتفظ بحاجة عن التحويل.</p>'
    + '<p><a href="/">الصفحة الرئيسية</a> · <a href="/help/">المساعدة</a> · <a href="/about/">عن رفيق</a></p>',
  push: null
}))
urls.push('/support/')
// One page per governorate, each row carrying its own source and its own review date.
for (const [gov, rows] of govGroups) {
  const path = `/schools/${slugOf(gov)}/`
  const dates = rows.map(s => s.checkedAt).filter(Boolean).sort()
  // The source links that more than one row on this page rests on, printed once under the rows.
  const sourceCount = new Map()
  for (const s of rows) if (isValidHttpsUrl(s.sourceUrl)) sourceCount.set(s.sourceUrl, (sourceCount.get(s.sourceUrl) || 0) + 1)
  const sharedSources = new Set([...sourceCount].filter(([, n]) => n >= 2).map(([u]) => u))
  const sharedSourceLines = sharedSources.size
    ? [...sharedSources].map(u => `<p class="note">المصدر لكل صفوف الجدول ما لم يُذكر غيره: <a href="${esc(u)}" rel="nofollow noopener"><bdi dir="ltr">${esc(hostOf(u))}</bdi></a></p>`).join('')
    : ''
  const newest = dates.length ? dates[dates.length - 1] : ''
  write(path, page({
    path,
    title: `مدارس ${gov}`,
    desc: `دليل مدارس ${gov}: ${arCount(rows.length, SCHOOL_FORMS)}، بالنوع والعنوان ومصدر كل صف وتاريخ مراجعته.`,
    body: `<h1>مدارس ${esc(gov)}</h1>`
      + `<p>${esc(arCount(rows.length, SCHOOL_FORMS))} في دليل رفيق. كل صف بيقول مصدره وتاريخ آخر مراجعة ليه، واللي لسه محتاج تأكيد مكتوب إنه كده.</p>`
      + (newest ? `<p class="note">أحدث مراجعة على الصفحة دي: ${esc(arDate(newest))}</p>` : '')
      + '<p class="note">دي نسخة من الدليل المدمج جوه تطبيق رفيق. الدليل مش سجل رسمي شامل، وبعض الشروط بتتغير كل سنة، فاتأكد من المدرسة أو من البوابة الرسمية قبل التقديم.</p>'
      + rows.map(s => schoolRow(s, sharedSources)).join('')
      + sharedSourceLines
      + '<p><a href="/schools/">كل المحافظات</a> · <a href="/official-sources">المصادر وتواريخ المراجعة</a></p>'
  }))
  urls.push(path)
}
// Pages Play Console and users link to; they are static HTML in public/.
// Pages serves the extensionless path with 200 and 308s the .html form, so the sitemap
// must list the URL that answers 200.
urls.push('/privacy', '/delete-account')

// No <lastmod>: every page is regenerated on each build, so a lastmod that always says
// "today" is an unreliable signal and Google may ignore it.
writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${ORIGIN}${u}</loc></url>`).join('\n')}\n</urlset>\n`)
writeFileSync('public/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`)
console.log('pages:', urls.length)
