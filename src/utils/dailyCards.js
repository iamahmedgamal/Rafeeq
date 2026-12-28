import { DAILY_CARD_DECK, DAILY_CARD_ROTATION, dailyRotationEligible } from '../data/dailyCardDeck.js'
import { DAILY_CARD_BANK, DAILY_CARD_BANK_START } from '../data/dailyCardBank.js'
import { PERSONAL_EVERY, pickRotationCard, rotationPool } from './dailyCardRotation.js'
export { readDailyCardLog, recordDailyCard, dailyCardHistory, DAILY_CARD_LOG_KEY, DAILY_CARD_LOG_LIMIT } from './dailyCardLog.js'

const dayMs=86400000
// WebView 91 = Chrome 91، وما بيعرفش timeZoneName:'longOffset' (نزل في Chrome 95): كان بيرمي RangeError وقت تحميل
// الموديول، فالتطبيق كله كان بيطلع شاشة بيضا على الأجهزة القديمة قبل أي رسم. مفيش فورماتير بيتعمل على مستوى
// الموديول من غير حماية، والمنطقة الزمنية بتتقري في الشكلين: 'GMT+02:00' من longOffset و'GMT+2' من shortOffset.
function cairoFormatter(locale, options, fallbacks) {
  for (const candidate of [options].concat(fallbacks || [])) {
    try { return new Intl.DateTimeFormat(locale, candidate) } catch {}
  }
  return null
}
const cairoDate=cairoFormatter('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'})
const cairoOffset=cairoFormatter('en',{timeZone:'Africa/Cairo',timeZoneName:'longOffset'},[
  {timeZone:'Africa/Cairo',timeZoneName:'shortOffset'},
  {timeZone:'Africa/Cairo',timeZoneName:'short'},
  {timeZone:'Africa/Cairo'}
])
// 'GMT+02:00' و'GMT+2' و'GMT+02' كلهم بيرجعوا '+02:00'. لو الشكل مش مفهوم، بيرجع فاضي والمنادي بيتعامل معاه.
function zoneOffset(parts) {
  const name=((parts||[]).find(part=>part.type==='timeZoneName')||{}).value||''
  const hit=name.match(/([+-])(\d{1,2})(?::?(\d\d))?/)
  if(!hit)return ''
  return hit[1]+String(Number(hit[2])).padStart(2,'0')+':'+(hit[3]||'00')
}
const dayString=day=>new Date(day*dayMs).toISOString().slice(0,10)
const ordinal=date=>Math.floor(Date.parse(date+'T00:00:00Z')/dayMs)

export function cairoDay(now=Date.now()) {
  if(!cairoDate)return new Date(now).toISOString().slice(0,10)
  const fields=Object.fromEntries(cairoDate.formatToParts(now).map(part=>[part.type,part.value]))
  return `${fields.year}-${fields.month}-${fields.day}`
}

export function normalizeDailyCards(raw, templates) {
  const {pin='',from='',through='',hour=12,interval=1,notices=false}=raw||{}
  const valid=date=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(ordinal(date))&&dayString(ordinal(date))===date
  if(typeof notices!=='boolean'||!Number.isInteger(hour)||hour<7||hour>21||![1,2,3,7].includes(interval))return null
  // A pin to a card that is not published (or no longer exists) is still refused: it would put a draft on the user's screen.
  if(pin&&!templates.some(row=>row.id===pin&&row.published))return null
  // A pin with no dates at all is not a broken window, it is "no pin": the deck rotates instead of the whole snapshot
  // being rejected, which used to lock every save in the studio. A window that is present but wrong stays refused.
  if(pin&&!from&&!through)return {pin:'',from:'',through:'',hour,interval,notices}
  if(pin&&(!valid(from)||!valid(through)||ordinal(through)-ordinal(from)>30||from>through))return null
  return {pin,from:pin?from:'',through:pin?through:'',hour,interval,notices}
}

// البطاقة اليومية بتيجي من ديك محمّل مع التطبيق، وكل بطاقة فيه ليها مصدر منشور. الاختيار بيمشي على
// التقويم بترتيب ثابت: النهاردة غير إمبارح دايمًا، ومفيش يوم بيرجع بطاقة الأسبوع اللي فات، والبطاقة
// بترجع تاني بعد ما الدورة (طول الديك) تخلص. اللوحة تقدر تثبّت بطاقة لفترة بحد أقصى ٣٠ يوم.
// الدورة بتلف على كتالوج مسقوف المصدر (٤ من كل صفحة)، والبطاقة اللي بتتحسب من بيانات المستخدم بتيجي
// قبل الثابتة في الأيام العادية. الكتالوج نفسه ما بينقصش: كل بطاقة لسه في المعرض والبحث.
const ROTATION_POOL=rotationPool(DAILY_CARD_ROTATION)

// البطاقة المثبّتة من اللوحة لازم يكون معاها نص. صف منشور بعنوان وجسم فاضيين هو بطاقة بيضا على شاشة
// المستخدم، فبنتعامل معاه كأنه مش موجود ونكمّل بالدورة بدل ما نعرضه.
const hasCopy=row=>!!row&&String(row.title||'').trim()!==''&&String(row.body||'').trim()!==''

// 28 Dec 2026 (main, on Ahmed's rule that a card changes without an app update): a year of cards, one per day, and the
// dashboard's copy of it first.
//
// The bank is a calendar, not a rotation: day D takes the card at its own place in the bank, so 365 days give 365
// different cards and the order is the order that was built and verified. The published bank - the dashboard document
// - is read first and wins whole when it can carry a year; the bundled bank is the fallback, so a device with no
// dashboard document still shows a different card every day instead of the same twenty-four verses.
const BANK_START=ordinal(DAILY_CARD_BANK_START)
const BANK_MIN_DAYS=365
export function dailyCardBankFor(config){
  const published=(config?.templates||[]).filter(row=>row.published&&hasCopy(row)&&dailyRotationEligible(row))
  if(published.length>=BANK_MIN_DAYS)return published
  return DAILY_CARD_BANK.length>=BANK_MIN_DAYS?DAILY_CARD_BANK:null
}

// يوم من كل ١٤ يوم لبطاقة المستخدم نفسها (ورق ناقص، مصروف الشهر، هدف قريب)، والباقي للبنك. نفس القاعدة اللي
// كانت في الدورة، بس محسوبة على مكان اليوم في البنك عشان ما تزحفش ترتيب الأيام.

// آخر سكة: الديك المحمّل نفسه. بطاقة حقيقية بمصدرها وتاريخ قراءتها، ومحسوبة من رقم اليوم، فاليوم بيفضل
// له بطاقته هو — مش بطاقة عامة بتتكرر ولا شاشة فاضية.
function dayCardFallback(day){
  const deck=DAILY_CARD_ROTATION
  if(!deck.length)return null
  const index=ordinal(day)
  return deck[((index%deck.length)+deck.length)%deck.length]
}

export function dailyCardOn(config, day, personal=[]) {
  const index=ordinal(day)
  if(!Number.isFinite(index))return null
  const pin=config?.daily
  if(pin?.pin&&day>=pin.from&&day<=pin.through){
    const match=(config?.templates||[]).find(row=>row.id===pin.pin&&row.published)
    if(hasCopy(match))return match
  }
  // الاختيار التلقائي لما مفيش تثبيت ساري، أو لما التثبيت ناقص النص. ومهما حصل، اليوم ما بيطلعش فاضي:
  // البنك الأول (سنة كاملة، بطاقة مختلفة كل يوم)، وبعدها الدورة، وبعدها بطاقة اليوم من الديك.
  const bank=dailyCardBankFor(config)
  if(bank){
    const offset=index-BANK_START
    const mine=(personal||[]).filter(Boolean)
    if(mine.length&&((offset%PERSONAL_EVERY)+PERSONAL_EVERY)%PERSONAL_EVERY===PERSONAL_EVERY-1){
      return mine[Math.floor(offset/PERSONAL_EVERY)%mine.length]
    }
    return bank[((offset%bank.length)+bank.length)%bank.length]
  }
  return pickRotationCard(day,ROTATION_POOL,personal)||dayCardFallback(day)
}

// كل اللي المستخدم يقدر يفتحه: الديك المحمّل الأول، وبعده البطاقات اللي متشيرة من لوحة التحكم.
// 27 ديسمبر 2026 (قرار أحمد عبر main): المعرض يعرض آيات وأدعية وحِكم وأحاديث بس. كروت الرسوم والأوراق
// مرجع للخدمات، فمش بتتعرض كبطاقة يوم — لا في الدوران (من 10 ديسمبر) ولا في المعرض (من النهاردة).
export function dailyCardLibrary(config) {
  const published=(config?.templates||[]).filter(row=>row.published)
  const ids=new Set(DAILY_CARD_DECK.map(row=>row.id))
  return [...DAILY_CARD_DECK,...published.filter(row=>!ids.has(row.id))].filter(dailyRotationEligible)
}

// البطاقة اللي المعرض بيفتحها: المكتبة الحالية الأول، وبعدها البطاقة اللي السجل حفظها بنصها.
// الديك بيتغيّر مع كل تحديث، فسطر في «الأيام اللي فاتت» ممكن يكون أيدره خرج من المكتبة؛ من غير ده
// المستخدم بيضغط على بطاقة شافها إمبارح فيطلعله إنها مش متاحة، رغم إن نصها محفوظ عنده.
export function dailyCardById(library, archived, id) {
  if (!id) return null
  const inLibrary=(library||[]).find(row=>row.id===id)
  if (inLibrary) return inLibrary
  const saved=(archived||[]).find(row=>row?.card?.id===id)
  return saved?saved.card:null
}

export function dailyCardReminders(config,now,isQuiet=()=>false) {
  if(!config?.daily?.notices)return []
  const {hour,interval}=config.daily
  const start=ordinal(cairoDay(now))
  return Array.from({length:7},(_,i)=>start+i).filter(day=>day%interval===0).flatMap(day=>{
    const date=dayString(day)
    const local=`${date}T${String(hour).padStart(2,'0')}:00:00`
    if(!cairoOffset)return []
    const offset=zoneOffset(cairoOffset.formatToParts(new Date(local+'Z')))
    if(!/^[+-]\d\d:\d\d$/.test(offset||''))return []
    const at=new Date(local+offset)
    const card=dailyCardOn(config,date)
    if(!card||at.getTime()<=now+2000||isQuiet(at))return []
    // Muse 16 Dec: the notice's title is the card's own title and the body is its first line. «بطاقة رفيق النهاردة»
    // says nothing a reader can act on, so it is gone.
    return [{key:date,title:card.title,body:String(card.body||'').split('\n')[0],at,extra:{targetTab:'cards',cardId:card.id}}]
  })
}