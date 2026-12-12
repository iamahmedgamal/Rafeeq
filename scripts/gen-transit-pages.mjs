// Snapshot pages for the transit data bundled in src/data/transit.js.
// No network, no Firebase: every row is rendered from the bundle, and every page says so.
// Rows without a source document are counted on the index and are not printed (see SOURCE_RULES).
import fs from 'node:fs'
import path from 'node:path'
import { PUBLIC_BUSES, INTERCITY_BUSES, MICROBUS_HUBS, GIZA_YARDS, CTA_FARE_SECTION_NOTE, CTA_ROUTE_DOCUMENT_EDITION } from '../src/data/transit.js'
import { arDate } from '../src/utils/dateFormat.js'
import { SITE_ORIGIN } from '../src/site/siteOrigin.js'

// The date this snapshot was exported from the bundle. Fixed, not the build clock: check-generated
// re-runs every generator and diffs the output, so a moving date would fail the build every day.
export const EXPORTED_AT = '2026-12-07'

const OUT = 'public/transit'
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

// A bus row is published only when it names the document it came from. A row with a URL is sourced;
// a row that only names a document title is sourced too. The rest wait for a document.
const isSourced = r => {
  try { new URL(r.source); return true } catch { return !!r.sourceDocumentTitle }
}
const published = r => isSourced(r) && !r.hidden

const hostOf = u => { try { return new URL(u).host.replace(/^www\./, '') } catch { return '' } }

const FARE_WITHHELD = 'الرسوم مش منشورة'
const UNCONFIRMED = 'غير مؤكد — راجع الجهة الرسمية قبل ما تعتمد عليه'

const STYLE = 'article{border-top:1px solid #dce6e3;padding:1rem 0;overflow-wrap:anywhere}li{margin:.5rem 0}h2{font-size:1rem}h3{font-size:.92rem;margin:1rem 0 .3rem;color:#0f3a3f}.src-host{margin:.1rem 0 .2rem;font-size:.85rem;color:#5b6b6e}.src-note{color:#5b6b6e}.count{font-weight:700}.flag{color:#8a4b00}.route{margin:.3rem 0;color:#33474a}bdi{white-space:nowrap}.snap{margin:1rem 0;padding:.75rem 1rem;background:#f3f7f6;border:1px solid #dce6e3;border-radius:.5rem;font-size:.92rem}'

// A day the reader sees is written in words; a day a machine reads stays ISO. The two patterns refuse a match
// inside a longer word or URL path, so links and sitemap entries keep their shape.
// The ISO one also has to let a full stop end the sentence: «… في 2026-11-28. باقي التلاتة …» is a day a reader
// reads, and the old lookahead refused it because the next character was a dot, the same guard that keeps
// «…/Pages/2025-11-30.aspx» intact. So a dot only refuses the match when a letter or digit follows it, which is
// what a file extension looks like. The hub note on السيدة عائشة was printing the day as numbers for that reason.
// A coordinate pair is not a day, so it stays as it is; what it needs is direction. «29.9612,30.9165» inside an
// Arabic sentence is a Latin run in right-to-left text, and unbidi'd the reader can see the two numbers swapped,
// which for a coordinate is a different place on the map. So the pair is wrapped, and the values are not touched.
const COORD_PAIR = /(?<![\d.])\d{1,2}\.\d{4,}\s*[,،]\s*\d{1,3}\.\d{4,}(?![\d])/g
const DAY_DMY = /(?<![\d/])(\d{1,2})\/(\d{1,2})\/((?:19|20)\d{2})(?![\d/])/g
const DAY_ISO = /(?<![\w/.-])((?:19|20)\d{2})-(\d{2})-(\d{2})(?![\w/-]|\.[\w])/g
// A bare host printed in running Arabic text breaks the line the same way a full URL does, so it is wrapped too. A
// token whose last label is a file extension is skipped, so an asset path is not treated as a host, and a version
// string cannot match because its last label is not letters.
const HOST_TEXT = /(?<![\w@/.-])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+([a-z]{2,6})(?![\w-])/gi
const FILE_EXT = new Set(['js','css','png','jpg','jpeg','svg','webp','gif','ico','woff','woff2','ttf','otf','pdf','html','htm','json','xml','txt','map','mp4','mp3','webmanifest','avif','heic'])
const hostInBdi = text => text.replace(HOST_TEXT, (token, tld) => FILE_EXT.has(tld.toLowerCase()) ? token : '<bdi dir="ltr">' + token + '</bdi>')
function datesInWords(html) {
  const scripts = []
  // <style> is raw text: a <bdi> written inside it is not markup (2026-12-09, same reason as urlsInBdi).
  const held = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, m => { scripts.push(m); return '\u0000' + (scripts.length - 1) + '\u0000' })
  const words = held.replace(/>([^<]+)</g, (m, text) => '>' + hostInBdi(text
    .replace(DAY_DMY, (d, a, b, y) => arDate(y + '-' + b.padStart(2, '0') + '-' + a.padStart(2, '0')))
    .replace(DAY_ISO, d => arDate(d))
    .replace(COORD_PAIR, pair => '<bdi dir="ltr">' + pair + '</bdi>')) + '<')
  return words.replace(/\u0000(\d+)\u0000/g, (m, i) => scripts[+i])
}

// A transit page is a real page with its own URL, so it carries its own description and canonical. The
// description is built from the page's own title and its count line, which keeps 16 pages from sharing one
// string; the canonical is filled in by write(), which is the only place that knows the page's path.
function page({ title, dir, body, up = '/transit' }) {
  const count = (String(body).match(/<p class="count">([^<]*)<\/p>/) || [])[1] || ''
  const description = `${title}${count ? ': ' + count : ''}. نسخة مصدّرة من بيانات تطبيق رفيق بتاريخ ${arDate(EXPORTED_AT)}؛ راجع المشغل قبل السفر.`
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} | رفيق</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="__CANONICAL__"><link rel="stylesheet" href="/privacy-style.css"><style>${STYLE}</style></head><body><main><nav><a href="/">رفيق</a><a href="/privacy.html">الخصوصية</a><a href="${up}">فهرس المواصلات</a></nav><h1>${esc(title)}</h1><p class="identity">رفيق تطبيق مستقل وغير حكومي، ولا يمثل أي جهة حكومية ولا ينفذ المعاملات نيابة عن المستخدم. المعلومات استرشادية.</p>
<p class="snap">دي نسخة مصدّرة بتاريخ <bdi dir="ltr">${EXPORTED_AT}</bdi> من البيانات المدمجة جوه تطبيق رفيق. التطبيق هو المصدر الحيّ؛ لو اتغيّر خط أو تعريفة بعد التاريخ ده، اللي في التطبيق هو الأصح. التغطية والمواعيد والأسعار مش كلها متحققة أو لحظية؛ راجع المشغل قبل السفر.</p>
${body}</main></body></html>`
}

const write = (rel, html) => {
  const p = path.join(OUT, rel, 'index.html')
  fs.mkdirSync(path.dirname(p), { recursive: true })
  // Pages serves the trailing-slash form with 200 and 308s the bare one, so the canonical is the slash form.
  const canonical = `${SITE_ORIGIN}/transit/${rel ? rel + '/' : ''}`
  fs.writeFileSync(p, datesInWords(html.replace('__CANONICAL__', canonical)))
}

// ---------- buses ----------
const busGroups = [
  { slug: 'cta', title: 'أتوبيسات هيئة النقل العام (القاهرة)', match: r => /هيئة النقل العام|نقل عام|أتوبيس العاصمة/.test(String(r.type || '')) },
  { slug: 'companies', title: 'خطوط شركات النقل الجماعي (القاهرة)', match: r => /شركات النقل الجماعي/.test(String(r.type || '')) },
]
const gizaDistricts = [
  ['omrania', 'العمرانية'], ['haram', 'الهرم'], ['ganob', 'جنوب الجيزة'],
  ['agouza', 'العجوزة'], ['bolak', 'بولاق الدكرور'], ['warak', 'الوراق'],
]

function busRow(r) {
  // The data states its own rule: a line whose document prints no fare appears with no price at all,
  // "not with a number and not with a phrase in its place". So only a withheld fare gets a phrase.
  const fare = r.fare ? `<p>${esc(r.fare)}</p>` : (r.fareWithheld ? `<p class="flag">${FARE_WITHHELD}</p>` : '')
  const date = r.sourceDocumentDate ? ` · <bdi dir="ltr">${esc(r.sourceDocumentDate)}</bdi>` : ''
  const edition = r.sourceEdition ? ` · ${esc(r.sourceEdition)}` : ''
  const src = isSourced(r)
    ? `<p class="src-host"><a href="${esc(r.source)}" rel="noopener noreferrer" target="_blank">${esc(hostOf(r.source) || r.sourceDocumentTitle)}</a>${date}${edition}</p>`
    : ''
  const unc = r.unconfirmed ? `<p class="flag">${UNCONFIRMED}</p>` : ''
  const merged = r.mergedFromNote ? `<p class="src-note">${esc(r.mergedFromNote)}</p>` : ''
  return `<article><h2>${esc(r.no)}</h2><p class="route">من ${esc(r.from)} إلى ${esc(r.to)}</p><p class="route">${esc(r.route)}</p>${fare}${src}${merged}${unc}</article>`
}

function busPage({ slug, title, rows, note = '' }) {
  const list = rows.filter(published)
  const hidden = rows.filter(r => isSourced(r) && r.hidden).length
  const body = `<p class="count">${list.length} خط منشور${hidden ? ` · ${hidden} خط مستبعد لأن التطبيق نفسه بيخفيه` : ''}</p>
${note ? `<p class="src-note">${esc(note)}</p>` : ''}
${list.map(busRow).join('\n')}`
  write(`buses/${slug}`, page({ title, dir: slug, body }))
  return list.length
}

const ctaPublished = PUBLIC_BUSES.filter(busGroups[0].match).filter(published)
const ctaOldEdition = ctaPublished.filter(r => r.source === CTA_ROUTE_DOCUMENT_EDITION.url).length
const ctaCurrent = ctaPublished.length - ctaOldEdition
const ctaCurrentDates = [...new Set(ctaPublished.filter(r => r.source !== CTA_ROUTE_DOCUMENT_EDITION.url).map(r => r.sourceDocumentDate).filter(Boolean))]
const ctaEditionNote = `${ctaCurrent} خط منشور من مستند المشغل${ctaCurrentDates.length === 1 ? ` (نسخة ${ctaCurrentDates[0]})` : ''}، و${ctaOldEdition} خط منشور من نسخة 2021 من مستند المشغل. النسخة 2021 تطبع أرقام الخطوط والمسارات بس، ومفيش فيها تاريخ مطبوع: تاريخ ملف الـ PDF نفسه 27 ديسمبر 2021، فمش بنقدمه كتاريخ نشر.`
const busCounts = {}
for (const g of busGroups) busCounts[g.slug] = busPage({ slug: g.slug, title: g.title, rows: PUBLIC_BUSES.filter(g.match), note: g.slug === 'cta' ? ctaEditionNote : '' })
for (const [slug, name] of gizaDistricts) {
  busCounts[`giza/${slug}`] = busPage({ slug: `giza/${slug}`, title: `خطوط حي ${name}`, note: 'صفحات الأحياء على موقع المحافظة بتطبع الخطوط والمسارات، ومش بتطبع أجرة؛ الخطوط دي بتظهر من غير سعر.', rows: PUBLIC_BUSES.filter(r => String(r.type || '').includes(`حي ${name}`)) })
}

// ---------- hubs by region ----------
const REGIONS = [
  { slug: 'greater-cairo', name: 'القاهرة الكبرى', cities: ['القاهرة', 'الجيزة', 'القاهرة الجديدة', 'العاصمة الإدارية'] },
  { slug: 'delta', name: 'الدلتا', cities: ['الشرقية', 'القليوبية', 'الغربية', 'الدقهلية', 'المنوفية', 'البحيرة', 'كفر الشيخ', 'دمياط'] },
  { slug: 'canal', name: 'مدن القناة', cities: ['الإسماعيلية', 'بورسعيد', 'السويس'] },
  { slug: 'alexandria', name: 'الإسكندرية', cities: ['الإسكندرية'] },
  { slug: 'upper-egypt', name: 'الصعيد', cities: ['الفيوم', 'بني سويف', 'المنيا', 'أسيوط', 'سوهاج', 'قنا', 'الأقصر', 'أسوان'] },
]
const STATUS = { official: 'موقف رسمي موثّق', partial: 'توثيق جزئي', unconfirmed: 'غير موثّق بعد' }

function hubArticle(h) {
  const v = h.verification || {}
  const routes = Array.isArray(h.routes) && h.routes.length ? `<ul>${h.routes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''
  const fare = h.fare ? `<p>${esc(h.fare)}</p>` : ''
  const ver = v.status ? `<p class="src-host">${esc(STATUS[v.status] || v.status)}${v.checkedAt ? ` · مراجعة ${esc(v.checkedAt)}` : ''}${v.source ? ` · ${esc(v.source)}` : ''}</p>` : ''
  const detail = v.detail ? `<p class="src-note">${esc(v.detail)}</p>` : ''
  const unc = h.unconfirmed ? `<p class="flag">${UNCONFIRMED}</p>` : ''
  return `<article><h2>${esc(h.hub)} — ${esc(h.city)}</h2>${routes}${fare}${ver}${detail}${unc}</article>`
}

const hubCounts = {}
for (const reg of REGIONS) {
  const rows = MICROBUS_HUBS.filter(h => reg.cities.includes(h.city))
  if (!rows.length) continue
  hubCounts[reg.slug] = rows.length
  write(`hubs/${reg.slug}`, page({ title: `مواقف الميكروباص — ${reg.name}`, dir: `hubs/${reg.slug}`, body: `<p class="count">${rows.length} موقف</p>\n${rows.map(hubArticle).join('\n')}` }))
}

// ---------- Giza yards ----------
const yardDistricts = [...new Set(GIZA_YARDS.map(y => y.district))]
const yardBody = yardDistricts.map(d => {
  const rows = GIZA_YARDS.filter(y => y.district === d)
  return `<h2>${esc(d)} — ${rows.length} ${rows.length === 1 ? 'موقف' : 'مواقف'}</h2>\n` + rows.map(y =>
    `<article><h3>${esc(y.name)}${y.status === 'closed' ? ` <span class="flag">· ${esc(y.statusText || 'مغلق')}</span>` : ''}</h3><p>${esc(y.address)} · ${esc(y.kind)}</p><p class="src-host"><a href="${esc(y.source)}" rel="noopener noreferrer" target="_blank">${esc(hostOf(y.source))}</a>${y.sourceCheckedAt ? ` · ${esc(y.sourceCheckedAt)}` : ''}</p></article>`
  ).join('\n')
}).join('\n')
write('yards', page({ title: 'مواقف وساحات الجيزة', dir: 'yards', body: `<p class="count">${GIZA_YARDS.length} موقف وساحة</p>\n${yardBody}` }))

// ---------- intercity ----------
// Every row here rests on the operator's own booking site, which is the authoritative page for that
// operator's timetable. No fare or time is printed as a number anywhere: the row points at the
// operator and says the numbers are read there at booking.
const intercityArticle = r => `<article><h2>${esc(r.route)}</h2><p>${esc(r.company)}${r.badge ? ` · ${esc(r.badge)}` : ''}</p><p class="src-host"><a href="${esc(r.url)}" rel="noopener noreferrer" target="_blank">${esc(hostOf(r.url))}</a></p><p>الأسعار والمواعيد بتتقرأ من الشركة نفسها وقت الحجز، مش منشورة عندنا.</p></article>`
write('intercity', page({ title: 'خطوط السفر بين المحافظات', dir: 'intercity', body: `<p class="count">${INTERCITY_BUSES.length} خط سفر · ${new Set(INTERCITY_BUSES.map(r => r.company)).size} شركة</p>\n${INTERCITY_BUSES.map(intercityArticle).join('\n')}` }))

// ---------- index ----------
const sourcedBuses = PUBLIC_BUSES.filter(isSourced)
const publishedBuses = sourcedBuses.filter(r => !r.hidden)
const waiting = PUBLIC_BUSES.filter(r => !isSourced(r))
const hiddenSourced = PUBLIC_BUSES.filter(r => isSourced(r) && r.hidden)
const waitingByType = [...waiting.reduce((m, r) => m.set(r.type || '(بدون نوع)', (m.get(r.type || '(بدون نوع)') || 0) + 1), new Map())].sort((a, b) => b[1] - a[1])
const link = (href, label, count) => `<li><a href="${href}">${esc(label)}</a> — ${count}</li>`

const indexBody = `<p class="count">${publishedBuses.length} خط أتوبيس منشور · ${MICROBUS_HUBS.length} موقف ميكروباص · ${GIZA_YARDS.length} موقف وساحة جيزة · ${INTERCITY_BUSES.length} خط سفر بين المحافظات</p>
<h2>أتوبيسات القاهرة والجيزة</h2>
<ul>${Object.entries(busCounts).map(([slug, n]) => link(`/transit/buses/${slug}`, slug.startsWith('giza/') ? `خطوط حي ${(gizaDistricts.find(([s]) => s === slug.split('/')[1]) || [])[1] || ''}` : busGroups.find(g => g.slug === slug).title, `${n} خط`)).join('')}</ul>
<h2>مواقف الميكروباص</h2>
<ul>${Object.entries(hubCounts).map(([slug, n]) => link(`/transit/hubs/${slug}`, REGIONS.find(r => r.slug === slug).name, `${n} موقف`)).join('')}</ul>
<h2>مواقف وساحات الجيزة</h2>
<ul>${link('/transit/yards', 'مواقف وساحات الجيزة', `${GIZA_YARDS.length} موقف`)}</ul>
<h2>خطوط السفر بين المحافظات</h2>
<ul>${link('/transit/intercity', 'خطوط السفر بين المحافظات', `${INTERCITY_BUSES.length} خط · ${new Set(INTERCITY_BUSES.map(r => r.company)).size} شركة`)}</ul>
<p>كل خط سفر مربوط بموقع الشركة اللي بتشغله، والأسعار والمواعيد بتتقرأ من هناك وقت الحجز.</p>
<h2>خطوط مستبعدة</h2>
<p>${hiddenSourced.length} خط في البيانات مساره وتعريفته من خبر صحفي مش من مستند رسمي، فالتطبيق نفسه بيخفيه لحد ما يتوفر مستند؛ مش منشور هنا.</p>
<h2>خطوط مستنية مصدر</h2>
<p>${waiting.length} خط أتوبيس موجود في بيانات التطبيق من غير مستند رسمي، فمش منشور هنا:</p>
<ul>${waitingByType.map(([t, n]) => `<li>${esc(t)} — ${n}</li>`).join('')}</ul>`

write('', page({ title: 'فهرس المواصلات', dir: '', body: indexBody, up: '/transit' }))

console.log(JSON.stringify({ buses: publishedBuses.length, waiting: waiting.length, hubs: MICROBUS_HUBS.length, yards: GIZA_YARDS.length, intercity: INTERCITY_BUSES.length, pages: Object.keys(busCounts).length + Object.keys(hubCounts).length + 3 }, null, 1))
