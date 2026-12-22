// Regenerating re-emits both HTML files from the bundled data, and two things drift from what is
// committed unless they are carried over by hand: the petroleum row (أسعار البنزين والسولار) comes out
// with its two links in the opposite order, and the file loses its trailing newline. Keep that row
// byte-for-byte when you regenerate, or the diff reads as a data change hidden inside a layout patch.
// No network, no Firebase reads: render the exact bundled references, not fresh verification.
import fs from 'node:fs'
import { BUILTIN } from '../src/data/services.js'
import { hostOf, serviceOfficialLinks } from '../src/utils/officialLinks.js'
import { REMOVED_SERVICES } from '../src/data/servicesRemoved.js'
import { arDate } from '../src/utils/dateFormat.js'
const esc = v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
// A merged page keeps its reader. When a service page was folded into a curated record, its id no longer
// has a page of its own - functions/_middleware.js 301s the old address to the record that carries the
// document now - so its source line has to live under that record's article, named for the document it
// belongs to. Otherwise a source a person could read this morning becomes unreadable because the page
// merged. A row with no mergedInto merged nothing: it is gone, and it gets nothing.
const MERGED_SOURCES = (() => {
  const byParent = {}
  for (const row of REMOVED_SERVICES) {
    if (!row.mergedInto || !row.sourceUrl) continue
    let url
    try {
      const parsed = new URL(row.sourceUrl)
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password) continue
      url = row.sourceUrl
    } catch { continue }
    ;(byParent[row.mergedInto] ||= []).push({ name: row.name, url })
  }
  return byParent
})()
export const sourceRows = (rows) => rows.map(row=>{
  const links=serviceOfficialLinks(row)
  const urls=[...new Set([row.sourceUrl,row.link,...(Array.isArray(row.extraSources)?row.extraSources:[])].filter(u=>{try{const x=new URL(u);return x.protocol==='https:'&&!x.username&&!x.password}catch{return false}}))]
  return {id:row.id,name:row.name,urls,hasPublicReference:!!(links.authority||links.portal)}
})
// Main source for each feature in the Play build, verified against the bundled code (host scan, 03/12/2026).
export const PLAY_FEATURE_SOURCES=[
  {title:'المواصلات',links:[
    ['https://www.nat.gov.eg/','الهيئة القومية للأنفاق'],
    ['https://cairometro.gov.eg/','شركة مترو القاهرة'],
    ['https://www.mobilitycairo.com/','RATP Dev Mobility Cairo (مشغل الخط الثالث)'],
    ['https://enr.gov.eg/','الهيئة القومية لسكك حديد مصر'],['https://obs.enr.gov.eg/','حجز سكك حديد مصر'],
    ['https://go-bus.com/','Go Bus'],['https://superjet.com.eg/','SuperJet'],['https://bluebus.com.eg/','Blue Bus'],['https://whitebusegypt.com/','White Bus (whitebusegypt.com)']],
    note:'مواعيد وأسعار بعض الرحلات مؤكدة من الصحافة، ومصدرها مكتوب جوه سجل الرحلة في التطبيق.'},
  {title:'المدارس',links:[
    ['https://moe.gov.eg/','وزارة التربية والتعليم'],['https://nes.moe.gov.eg/','منصة نتيجة الثانوية العامة'],['https://ejs4students.moe.gov.eg/','منصة استعلام الطلاب'],['https://emis.gov.eg/','منصة EMIS التعليمية'],
    ['https://egyptschools.info/','دليل المدارس egyptschools.info']],
    note:'رابط صفحة كل مدرسة مكتوب في سجلها جوه التطبيق، وبعض المدارس ليها مواقعها الرسمية المذكورة في سجلها.'},
  {title:'المرافق والفواتير',links:[
    ['https://egyptera.org/','شرائح الكهرباء (egyptera.org)'],
    ['https://www.hcww.com.eg/','الشركة القابضة لمياه الشرب والصرف'],['https://dsp.hcww.com.eg/calcBill','حاسبة فاتورة المياه'],
    ['https://www.petroleum.gov.eg/','وزارة البترول (البوتاجاز وأسعار الطاقة)'],
    ['https://te.eg/','المصرية للاتصالات WE (te.eg)'],
    ['https://idsc.gov.eg/','مركز المعلومات ودعم اتخاذ القرار بمجلس الوزراء']],
    note:'الأسعار اللي مش منشورة في صفحة رسمية مؤكدة من الصحافة، ومصدرها مكتوب مع السجل.'},
  {title:'مواقيت الصلاة والقرآن والإذاعة',links:[
    ['https://aladhan.com/','مواقيت الصلاة: AlAdhan (api.aladhan.com)'],
    ['https://alquran.cloud/','نص القرآن والتفسير والصوتيات: AlQuran Cloud (api.alquran.cloud)'],
    ['https://cdn.islamic.network/','Islamic Network (cdn.islamic.network)'],
    ['https://everyayah.com/','التلاوات: EveryAyah (everyayah.com)'],['https://mirrors.quranicaudio.com/','QuranicAudio (mirrors.quranicaudio.com)'],
    ['https://cdn.jsdelivr.net/','صفحات المصحف: MushafDatabase عبر jsDelivr (cdn.jsdelivr.net)'],
    ['https://www.mp3quran.net/','إذاعة القرآن الكريم: MP3Quran (mp3quran.net) عبر RadioJar']]},
  {title:'الطقس',links:[['https://open-meteo.com/','Open-Meteo (api.open-meteo.com)']]},
  {title:'أسعار الصرف والذهب',links:[
    ['https://geneh.app/','أسعار الصرف: تطبيق «جنيه» (geneh.app)، مراجعة كل ساعة'],
    ['https://getdaleelak.com/','أسعار الذهب: «آي صاغة» عبر «دليلك» (getdaleelak.com)']],
    note:'النسخ الأقدم من التطبيق كانت بتعرض أسعار الصرف من exchangerate.dev.'},
  {title:'الخرائط والأماكن',links:[
    ['https://www.openstreetmap.org/','بيانات الخرائط: OpenStreetMap (رخصة ODbL)'],
    ['https://nominatim.openstreetmap.org/','تحديد اسم المدينة: Nominatim'],
    ['https://router.project-osrm.org/','حساب المسافة بالسيارة: OSRM']],
    note:'الإحداثيات التقريبية لأماكن المكاتب مكتوب مصدرها جوه سجل كل مكان.'},
  {title:'المنتجات والحملات الشعبية',links:[
    ['https://world.openfoodfacts.org/','بيانات المنتجات: Open Food Facts وOpen Beauty Facts وOpen Products Facts (رخصة ODbL)'],
    ['https://albadeel.org/','دليل المقاطعة: البديل (albadeel.org)'],
    ['https://bdsmovement.net/','حملة BDS (bdsmovement.net)'],
    ['https://www.israel.com/','التسجيل الإسرائيلي: الموقع الرسمي (israel.com)'],
    ['https://www.buycott.com/','Buycott (في سجلات أقدم)']],
    note:'كل منتج بيعرض تصنيفه وتاريخ مراجعته ومصدره، ومصادر كتير منها مواقع الشركات نفسها وصحف ومقالات.'},
  {title:'السفر والتأشيرات',links:[
    ['https://www.mfa.gov.eg/','وزارة الخارجية المصرية (mfa.gov.eg)'],
    ['https://www.gov.uk/','المواقع الرسمية لحكومات كل وجهة (مثال: gov.uk)'],['https://travel.state.gov/','travel.state.gov'],['https://u.ae/','u.ae'],['https://www.canada.ca/','canada.ca'],['https://www.gdrfad.gov.ae/','gdrfad.gov.ae'],
    ['https://visa.vfsglobal.com/','منصات التأشيرة الرسمية: VFS Global'],['https://www.tlscontact.com/','TLScontact'],['https://wafid.com/','وافد (wafid.com)']],
    note:'كل دليل سفر بيعرض مصادره وتاريخ قراءتها جوه التطبيق.'},
  {title:'المساعد الذكي',links:[['https://ai.google.dev/','نموذج Google Gemini من جوجل']],
    note:'المساعد ممكن يخطئ، ورده مش مرجع رسمي.'},
  {title:'الخط',links:[['https://fonts.google.com/','خط Alexandria برخصة الخطوط المفتوحة SIL OFL 1.1']]}
]
// Links the sources page must not print at all, on either page (22 Dec 2026 link audit). Three of them answer with an
// error from anywhere, one is an API rather than a page, two are not sources of information at all, and four answer
// 200 with nothing a person or a reviewer can read - a «sources» page that lists an empty page is the defect the audit
// found. The app's own rows keep their provenance: this removes the link from the published list, not from the data.
const OMITTED_SOURCES = new Map([
  ['https://mirrors.quranicaudio.com/', '404 from every network'],
  ['https://router.project-osrm.org/', '400: an API endpoint, not a page to read'],
  ['https://cdn.jsdelivr.net/', 'a CDN, not a source'],
  ['https://fonts.google.com/', 'a font licence, not a source of information'],
  ['https://ai.google.dev/', "the assistant model's vendor documentation, not a source of the app's data"],
  ['https://services.rta.gov.eg/login', 'a sign-in wall, not an information page'],
  ['https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=3', 'answers 200 with no readable text'],
  ['https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6', 'answers 200 with no readable text'],
  // The one nile.eg address the data cites that answers 404, on two attempts from two networks. The other
  // nile.eg address the data cites (التسعير التلقائى, without «البتر») answers 3842 characters of text, and the
  // host root answers 10529: the host stays, this path leaves (22 Dec 2026, the owner's rule below).
  ['https://www.nile.eg/%d9%84%d8%ac%d9%86%d8%a9-%d8%a7%d9%84%d8%aa%d8%b3%d8%b9%d9%8a%d8%b1-%d8%a7%d9%84%d8%aa%d9%82%d8%a7%d8%a6%d9%89-%d9%84%d9%84%d9%85%d9%86%d8%aa%d8%ac%d8%a7%d8%aa-%d8%a7%d9%84%d8%a8%d8%aa%d8%b1-3', 'the cited page answered 404 on two attempts']
])
// A source whose cited page moved to another host on the same authority: the row keeps a working link rather than the
// dead one, and the list does not lose the source.
const SOURCE_REPLACEMENTS = new Map([
  ['https://www.ewra.gov.eg/', 'https://sys.ewra.gov.eg/']
])
const replaceSource = u => SOURCE_REPLACEMENTS.get(u) || u
// A host leaves the list only when every one of its cited paths fails, on a second attempt, for a reason a retry
// cannot fix. One dead path is a dead path, not a dead host: the owner's rule, 22 Dec 2026, after nosi.gov.eg (cited
// 2393 times in the data) and nile.eg (whose root answers 10 KB of text) were dropped whole for one 503 and one 404.
const OMITTED_HOSTS = new Map([
  // psm.gov.eg answers with a certificate that expired on 2 January 2024: a tap shows a security warning before any
  // content, on every path, and no retry changes a certificate. It is not a link we control, so it leaves the list
  // rather than being "fixed".
  ['psm.gov.eg', 'every path fails: its certificate expired on 2 January 2024'],
])
const sourceOmitted = u => {
  if (!u) return true
  // The ministry press release renders client-side, so a reader without JavaScript sees an empty page; the ministry
  // root renders without JavaScript and is the same source, so it replaces the article on both pages.
  if (u.startsWith('https://moj.gov.eg/press-release/')) return false
  if (OMITTED_SOURCES.has(u)) return true
  const host = hostOf(u)
  for (const [blocked, why] of OMITTED_HOSTS) if (host === blocked || host.endsWith('.' + blocked)) return true
  return false
}
// A day the reader sees is written in words; a day a machine reads stays ISO. The two patterns refuse a match
// inside a longer word or URL path, so links and sitemap entries keep their shape.
const playFeatureSections=PLAY_FEATURE_SOURCES.map(s=>`<article><h2>${s.title}</h2><ul>${s.links.filter(l=>!sourceOmitted(l[0])).map(l=>{const h=hostOf(l[0]);return `<li><a href="${esc(l[0])}" rel="noopener noreferrer" target="_blank">${esc(l[1])}</a>${l[1].includes(h)?'':` <bdi dir="ltr">(${esc(h)})</bdi>`}</li>`}).join('')}</ul>${s.note?`<p>${s.note}</p>`:''}</article>`).join('\n')
// The Play listing's sources page is read by reviewers outside Egypt, where some official hosts
// refuse the connection. The note says the error comes from the site, not from a dead link.
const playNote=`<p>بعض المواقع الرسمية المصرية لا تفتح إلا من داخل مصر، فقد تظهر لك رسالة عدم اتصال عند فتح بعض الروابط من الخارج. هذا من جهة الموقع الرسمي وليس عطلاً في الرابط.</p><p dir="ltr" lang="en" style="text-align:left">Some official Egyptian websites open only from inside Egypt. If a link below shows a connection error from abroad, that comes from the official site, not from a broken link.</p>`
// Play page only (04/12/2026 listing audit): a plain link checker reads these as broken. tagned.mod.gov.eg answers
// 200 with the title "Request Rejected" outside Egypt, www.ewra.gov.eg root is 404, and the moj press release renders
// client-side so it reads empty (replaced by the ministry root, which renders without JavaScript). The app's own rows and the full site page keep them; only this reviewer page drops them.
const playPageOmits=u=>hostOf(u)==='tagned.mod.gov.eg'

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
  const held = html.replace(/<script[\s\S]*?<\/script>/gi, m => { scripts.push(m); return '\u0000' + (scripts.length - 1) + '\u0000' })
  const words = held.replace(/>([^<]+)</g, (m, text) => '>' + text
    .replace(DAY_DMY, (d, a, b, y) => arDate(y + '-' + b.padStart(2, '0') + '-' + a.padStart(2, '0')))
    .replace(DAY_ISO, d => arDate(d)) + '<')
  return words.replace(/\u0000(\d+)\u0000/g, (m, i) => scripts[+i])
}

function render(play){
  const rows=sourceRows(BUILTIN).map(row=>({...row,urls:[...new Set(row.urls.map(replaceSource).filter(u=>!sourceOmitted(u)&&!(play&&playPageOmits(u))).map(u=>u.startsWith('https://moj.gov.eg/press-release/')?'https://moj.gov.eg/':u))]}))
  // One line per document: the parent's own sources stay as they are, then every merged document with the
  // source it belongs to. A URL already listed on the article is not linked twice - the document is named
  // and pointed at the reference above - so the same official source never appears as two lines.
  // The host is stated once for the block and the document name carries the link: twenty-five lines
  // each ending in the same "open the reference" phrase hide the one thing the reader came for, which
  // document has which source.
  const mergedBlock=(row,own)=>{
    const docs=MERGED_SOURCES[row.id]
    if(!docs||!docs.length)return ''
    const byHost=new Map()
    for(const d of docs){
      const shown=play&&d.url.startsWith('https://moj.gov.eg/press-release/')?'https://moj.gov.eg/':d.url
      if(play&&playPageOmits(shown))continue
      const host=hostOf(shown)
      if(!byHost.has(host))byHost.set(host,new Map())
      const urls=byHost.get(host)
      if(!urls.has(shown))urls.set(shown,[])
      urls.get(shown).push(d.name)
    }
    if(!byHost.size)return ''
    const parts=[...byHost].map(([host,urls])=>{
      const items=[...urls].map(([url,names])=>{
        const label=esc(names.join('، '))
        // The source is already listed on the parent above: name the document, do not link the same URL twice.
        if(own.has(url))return `<li>${label} <span class="src-note">— نفس المرجع المذكور فوق</span></li>`
        // A merged document whose page is also cited by other records belongs in the shared section too:
        // name it here and point at that entry rather than opening the same page a second time.
        if(sharedId.has(url))return `<li><a href="#${sharedId.get(url)}">${label}</a> <span class="src-note">— مستند مشترك، مذكور في المستندات المشتركة فوق</span></li>`
        return `<li><a href="${esc(url)}" rel="noopener noreferrer" target="_blank">${label}</a></li>`
      }).join('')
      return `<p class="src-host"><bdi dir="ltr">${esc(host)}</bdi></p><ul>${items}</ul>`
    }).join('')
    return `<h3>مستندات الخدمة ومصادرها</h3>${parts}`
  }
  // One service often cites three pages on the same domain. Three identical «host — فتح المرجع» lines
  // tell a reader nothing about which one to open, so the label carries the address itself: host plus
  // the decoded path, which is also what turns a percent-encoded Arabic slug back into words.
  const refLabel=u=>{
    const host=hostOf(u)
    let path=''
    try{path=new URL(u).pathname.split('/').map(seg=>{try{return decodeURIComponent(seg)}catch{return seg}}).join('/').replace(/\/+$/,'')}catch{}
    const label=host+path
    return label.length>90?label.slice(0,89)+'…':label
  }
  // One published statement can be the ground under several records. Printing its link once per record
  // turns one document into eight identical lines and hides the fact that it supports eight things, so a
  // document cited by more than one record is listed once, with the records that rest on it, and each
  // record points at that entry instead of opening the same page again.
  const citeCount=new Map()
  const bump=u=>citeCount.set(u,(citeCount.get(u)||0)+1)
  for(const row of rows){
    for(const u of row.urls)bump(u)
    // A merged document counts as a citation of the same page: one record plus one merged document
    // is still the same link printed twice, so it belongs in the shared section like any other.
    for(const d of (MERGED_SOURCES[row.id]||[]))bump(play&&d.url.startsWith('https://moj.gov.eg/press-release/')?'https://moj.gov.eg/':d.url)
  }
  const shared=[...citeCount].filter(([,n])=>n>1).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
  const sharedId=new Map(shared.map(([u],k)=>[u,`shared-${k+1}`]))
  const sharedSection=shared.length?`<h2 class="sec">المستندات المشتركة</h2><p class="src-note">المستندات دي بتدعم أكتر من سجل، فكل واحد منها مذكور هنا مرة واحدة، والسجلات اللي بتعتمد عليه بتشاور عليه.</p>`+shared.map(([u,n])=>{
    const names=rows.filter(r=>r.urls.includes(u)).map(r=>r.name)
    return `<article id="${sharedId.get(u)}"><h2><a href="${esc(u)}" rel="noopener noreferrer" target="_blank"><bdi dir="ltr">${esc(refLabel(u))}</bdi> — فتح المرجع</a></h2><p class="src-note">يدعم ${n} سجل: ${esc(names.join('، '))}</p></article>`
  }).join('\n'):''
  const article=rows.map(row=>`<article><h2>${esc(row.name)}</h2>${row.urls.length?`<ul>${row.urls.map(u=>sharedId.has(u)?`<li><a href="#${sharedId.get(u)}"><bdi dir="ltr">${esc(refLabel(u))}</bdi></a> <span class="src-note">— مستند مشترك، مذكور في المستندات المشتركة فوق</span></li>`:`<li><a href="${esc(u)}" rel="noopener noreferrer" target="_blank"><bdi dir="ltr">${esc(refLabel(u))}</bdi> — فتح المرجع</a></li>`).join('')}</ul>`:'<p>لا يوجد رابط مباشر في البيانات المدمجة؛ راجع الجهة المختصة.</p>'}${mergedBlock(row,new Set(row.urls))}</article>`).join('\n')
  const title=play?'مصادر المعلومات في رفيق':'مصادر المعلومات الحكومية'
  const intro=play
    ?'دي قائمة المصادر الرئيسية لكل ميزة في رفيق. كل سجل جوه التطبيق بيعرض مصدره جنبه، والسجلات المضافة عن بعد بتعرض مراجعها بنفس الطريقة. القائمة مش إثبات إن الروابط شغالة أو إن الرسوم محدثة؛ الروابط والمعلومات ممكن تتغير. راجع الجهة الرسمية قبل أي إجراء.'
    :'هذه قائمة مراجع البيانات المدمجة في نسخة الموقع الكاملة، وليست إثباتًا لصلاحية الروابط أو حداثة الرسوم. قد تتغير الروابط والمعلومات. راجع الجهة الرسمية قبل أي إجراء. السجلات المضافة عن بعد قد تحتوي مراجع أخرى تظهر داخل التطبيق.'
  const govSection=`<h2 class="sec">المعاملات والخدمات الحكومية</h2><p>بوابات مرجعية: <a href="https://digital.gov.eg/">مصر الرقمية</a> · <a href="https://moi.gov.eg/">وزارة الداخلية</a></p>${sharedSection}${article}`
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | رفيق</title>${play?'':'<meta name="description" content="قائمة المراجع الحكومية اللي بيعتمد عليها رفيق، لكل مصدر اسمه ورابطه وتاريخ قراءته، وحدود كل رقم منشور عليه."><link rel="canonical" href="https://rafeeq-eg.pages.dev/official-sources">'}<link rel="stylesheet" href="/privacy-style.css"><link rel="stylesheet" href="/site-motion.css"><style>article{border-top:1px solid #dce6e3;padding:1rem 0;overflow-wrap:anywhere}li{margin:.5rem 0}h2{font-size:1rem}h3{font-size:.92rem;margin:1rem 0 .3rem;color:#0f3a3f}.src-host{margin:.1rem 0 .2rem;font-size:.85rem;color:#5b6b6e}.src-note{color:#5b6b6e}${play?'h2.sec{font-size:1.15rem;margin:2rem 0 .5rem}':''}</style></head><body><main><nav><a href="/">رفيق</a><a href="/${play?'privacy-play':'privacy'}.html">الخصوصية</a></nav><h1>${title}</h1><p class="identity">رفيق تطبيق مستقل وغير حكومي، ولا يمثل أي جهة حكومية ولا ينفذ المعاملات نيابة عن المستخدم. المعلومات استرشادية.</p>${play?playNote:''}<p>${intro}</p>${play?govSection+playFeatureSections:`<p>بوابات مرجعية: <a href="https://digital.gov.eg/">مصر الرقمية</a> · <a href="https://moi.gov.eg/">وزارة الداخلية</a></p>${sharedSection}${article}`}</main><script src="/site-motion.js" defer></script></body></html>`
}
for(const play of [false,true])fs.writeFileSync(`public/official-sources${play?'-play':''}.html`,urlsInBdi(datesInWords(render(play))))
