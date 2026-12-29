import { isValidHttpsUrl } from './dataValidation.js'
import { toLatinDigits } from './fees.js'
import { SITE_ORIGIN } from '../site/siteOrigin.js'
import { DAILY_CARD_DECK } from '../data/dailyCardDeck.js'
import { normalizeDailyCards } from './dailyCards.js'
import { APP_CARD_KINDS, APP_CARD_PALETTES, APP_BANK_MIN_DAYS, APP_CARD_LIMIT, appCardKindOk, appCardPaletteOk } from './appCardContract.js'

export const CARD_PALETTES = Object.freeze({
  nile:{ label:'النيل', background:'#F0F8F4', accent:'#123F46' },
  sand:{ label:'البردي', background:'#FFF8E8', accent:'#78350F' },
  sea:{ label:'البحر', background:'#EFF7FF', accent:'#0C4A6E' },
  // الخلفية الغامقة متاحة للكل مش لـ«Pro»: بطاقة بيضاء في الوضع الغامق بتبقى فلاشة في العين.
  night:{ label:'ليلي', background:'#0F172A', accent:'#E2E8F0', dark:true }
})
// Pro-only card looks: [start, end, ink, accent] replace the kind colours. The core look stays free.
export const CARD_SKINS = Object.freeze({
  gold:{ label:'ذهبي', colors:['#1B1A17','#2E2A1F','#FFF4D6','#D4A93C'] },
  emerald:{ label:'زمردي', colors:['#0B3B2E','#0F5A44','#E9FFF6','#6EE7B7'] },
  night:{ label:'ليلي', colors:['#0F172A','#1E293B','#F1F5F9','#93C5FD'] }
})
// شكل غامق مجاني للكل. بيشتغل زي أي شكل تاني في الرسم، والفارق الوحيد إنه مش محتاج اشتراك.
export const CARD_FREE_SKINS = Object.freeze({
  dark:{ label:'غامق', colors:['#0B1220','#16233A','#F1F5F9','#93C5FD'] }
})
export const skinColors = (id, isPro) => (Object.hasOwn(CARD_FREE_SKINS, id) ? CARD_FREE_SKINS[id].colors : isPro && Object.hasOwn(CARD_SKINS, id) ? CARD_SKINS[id].colors : null)
export const CARD_KINDS = Object.freeze({
  devotional:['دعاء وذكر','Supplication'],
  hadith:['حديث','Hadith'],
  information:['معلومات وخدمات','Information'],
  family:['أسرة','Family'],
  community:['مجتمع','Community'],
  product:['منتج وبدائل','Product and alternatives'],
  promo:['دعوة للتطبيق','App invitation']
})
export const CARD_FORMATS = Object.freeze({
  square:[1080,1080,'1:1'],
  portrait:[1080,1350,'4:5'],
  story:[1080,1920,'9:16'],
  landscape:[1200,675,'16:9']
})

// Rafeeq-authored layouts and copy. Religious quotations link to their verse.
export const STARTER_CARDS = [
  {id:'rabbi-zidni-ilma',title:'رَبِّ زِدْنِي عِلْمًا',body:'رَبِّ زِدْنِي عِلْمًا',attribution:'طه · من الآية 114',source:'https://quran.com/20/114',kind:'devotional',palette:'nile',published:true},
  {id:'dhikr-reminder',title:'طمأنينة الذكر',body:'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',attribution:'الرعد · من الآية 28',source:'https://quran.com/13/28',kind:'devotional',palette:'sand',published:true},
  {id:'check-the-source',title:'راجع المصدر قبل المشوار',body:'افتح رابط الجهة المختصة قبل ما تتحرّك. راجع الأوراق المطلوبة والمواعيد من المصدر، واحتفظ بعنوان المكان عندك.',source:'https://rafeeq-eg.pages.dev/services',kind:'information',palette:'sea',published:true},
  {id:'help-the-next-person',title:'خلّي تجربتك تفيد غيرك',body:'لو كتبت عن مشوار أو خدمة، حط المصدر وتاريخ تجربتك وسيب أي بيانات شخصية برا المنشور.',source:'https://rafeeq-eg.pages.dev/',kind:'community',palette:'nile',published:true},
  {id:'discover-rafeeq',title:'رفيق معاك في مشاويرك',body:'دليل الخدمات والمواصلات والبطاقات في مكان واحد. افتح رفيق وشوف اللي ينفعك النهاردة.',source:'https://rafeeq-eg.pages.dev/',kind:'promo',palette:'nile',published:true}
]

// سقف عدد البطاقات في المستند الواحد. اترفع من 20 لـ200 عشان البطاقة اليومية تفضل تزيد كل يوم من غير ما
// المستند يتقفل؛ بعد كده الحد الفعلي هو حد مستند فايرستور نفسه (1 ميجابايت)، واختبار السعة بيقيس الحجم.
// One number, from src/utils/appCardContract.js: the cap is part of the app's contract, not a local taste.
export const CARD_TEMPLATE_LIMIT=APP_CARD_LIMIT
// The bundled deck is frozen in the APK and merged at render time; it is never the published document. The ceiling
// alone used to keep it out (129 cards against a 20-card cap), and raising the cap took that away, so the deck's own
// ids are refused here instead: a published document may not carry a single one of them.
const DECK_IDS=new Set(DAILY_CARD_DECK.map(card=>card.id))
// A year bank is not a copy of the frozen deck, it is the deck's successor: 19 of its rows are the same verses with the
// same id, the same text and the same source as the bundled ones (measured 29 Dec 2026: 19/19 identical on both). The
// rule below exists to stop the deck being shipped inside a published document, so it keeps refusing any smaller
// document that carries a deck id, and lets a full bank through. The same number the card reader uses to decide a
// document can carry a year (src/utils/dailyCards.js BANK_MIN_DAYS); a test pins the two together.
export const BANK_MIN_DAYS=APP_BANK_MIN_DAYS
export const publicCardsStudio=raw=>raw===null?{schemaVersion:1,templates:STARTER_CARDS}:cardsStudio(raw)

// 11 Dec 2026: a field with Arabic-Indic digits used to come back empty, so an optional field (the source line
// printed on the card) vanished without a word and the card published without its credit. Ahmed's rule is that a
// number on a screen is Latin digits, not that the panel refuses the text, so the digits are converted here - the
// one place every card field passes through - and nothing is dropped.
const text=(value,max)=>typeof value==='string'?toLatinDigits(value).trim().slice(0,max):''
export function studioCardCopy(template) {
  const signature=value=>value.normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().toLowerCase()
  const body=template.body.trim()
  if(signature(template.title)===signature(body))return {title:'',body}
  // 27 Dec 2026: a hadith card is the saying and its source, like a verse card, so it carries no title either.
  return {title:template.kind==='devotional'||template.kind==='hadith'?'':template.title,body}
}

// 29 Dec 2026 (main): a document the app will refuse must be refused HERE, with the reason, before anything is
// published. The app's reader rejects the whole document when it meets a kind it does not know, so a save that passes
// this studio and fails there is a publish that silently changes nothing - the dashboard says it saved, the app keeps
// its own rotation, and nobody knows. `cardsStudioProblem` is the reason; `cardsStudio` keeps returning null so every
// existing caller behaves exactly as before.
export function cardsStudioProblem(raw) {
  if (raw?.schemaVersion!==1) return 'بطاقات رفيق لازم تكون schemaVersion = 1.'
  if (!Array.isArray(raw.templates)) return 'حقل templates في بطاقات رفيق لازم يكون مصفوفة.'
  if (raw.templates.length>CARD_TEMPLATE_LIMIT) return `عدد البطاقات ${raw.templates.length} أكتر من الحد ${CARD_TEMPLATE_LIMIT}.`
  const isYearBank=raw.templates.length>=BANK_MIN_DAYS
  const deckHit=raw.templates.find(template=>DECK_IDS.has(String(template?.id||'')))
  if (!isYearBank&&deckHit) return `البطاقة «${deckHit.id}» من الديك المحمّل، ومستند أصغر من ${BANK_MIN_DAYS} بطاقة مايحملش id منها.`
  const ids=new Set()
  for (const [index, template] of raw.templates.entries()) {
    const id=text(template?.id,40)
    const label=`البطاقة رقم ${index+1}${id?` (${id})`:''}`
    if (!/^[a-z0-9_-]{1,40}$/.test(id)) return `المعرّف (id) في ${label} لازم حروف إنجليزية صغيرة وأرقام وشرطات، 40 حرف على الأكثر.`
    if (ids.has(id)) return `المعرّف (id) "${id}" مكرر في ${label}.`
    if (!text(template?.title,64)) return `العنوان (title) ناقص في ${label}.`
    if (!text(template?.body,700)) return `النص (body) ناقص في ${label}.`
    if (!appCardPaletteOk(template?.palette)) return `اللوحة (palette) "${String(template?.palette??'')}" في ${label} مش من الأربعة اللي التطبيق بيرسمها (${APP_CARD_PALETTES.join('، ')}).`
    if (!isValidHttpsUrl(text(template?.source,500).replace(/^https:\/\/rafeeq-eg\.vercel\.app(?=\/|$)/,SITE_ORIGIN))) return `المصدر (source) في ${label} لازم يكون لينك https.`
    // The app's list, not the studio's: `hadith` is a kind the studio can render and the app's reader does not know,
    // and one unknown kind costs the whole document.
    if (template?.kind && !appCardKindOk(template.kind)) return `النوع (kind) "${String(template.kind)}" في ${label} مش من الأنواع اللي التطبيق بيقبلها (${APP_CARD_KINDS.join('، ')}).`
    ids.add(id)
  }
  if (raw.daily && normalizeDailyCards(raw.daily, raw.templates.map(template=>({id:text(template?.id,40),published:template?.published===true})))===null) {
    const pin=String(raw.daily?.pin||'')
    if (pin && !raw.templates.some(template=>text(template?.id,40)===pin && template?.published===true)) return `بطاقة اليوم المثبّتة «${pin}» مش موجودة في المستند كبطاقة منشورة.`
    return 'إعدادات بطاقة اليوم (daily) فيها حقل مش صالح: الساعة 7–21، والتكرار 1 أو 2 أو 3 أو 7، والتواريخ yyyy-mm-dd.'
  }
  return ''
}

export function cardsStudio(raw) {
  if (cardsStudioProblem(raw)) return null
  const ids=new Set()
  const templates=[]
  for (const template of raw.templates) {
    const id=text(template.id,40)
    const title=text(template.title,64)
    const body=text(template.body,700)
    // Cards published before the move carry the old Vercel address; show and link the canonical site instead.
    const source=text(template.source,500).replace(/^https:\/\/rafeeq-eg\.vercel\.app(?=\/|$)/,SITE_ORIGIN)
    if (!/^[a-z0-9_-]{1,40}$/.test(id)||ids.has(id)||!title||!body||!Object.hasOwn(CARD_PALETTES,template.palette)||!isValidHttpsUrl(source)) return null
    ids.add(id)
    if(template.kind&&!Object.hasOwn(CARD_KINDS,template.kind))return null
    const attribution=text(template.attribution,100)
    const updatedAt=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(String(template.updatedAt||''))?template.updatedAt:''
    templates.push({id,title,body,source,palette:template.palette,published:template.published===true,
      ...(template.kind?{kind:template.kind}:{}),...(attribution?{attribution}:{}),...(updatedAt?{updatedAt}:{})})
  }
  const daily=raw.daily?normalizeDailyCards(raw.daily,templates):undefined
  if(daily===null)return null
  return {schemaVersion:1,templates,...(daily?{daily}:{})}
}
