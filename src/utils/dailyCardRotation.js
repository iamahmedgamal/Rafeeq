// دورة «بطاقة اليوم»: قاعدة القرآن، وسقف المصدر، وأولوية البطاقة اللي بتتحسب من بيانات المستخدم.
//
// الديك كتالوج، والدورة اللي بتلف اختيار مختلف: الكتالوج بيفضل فيه كل البطاقات للبحث والمعرض، لكن
// الاختيار اليومي ما بياخدش أكتر من ٤ بطاقات من نفس صفحة المصدر — ١٩ من ٦٤ من موقع الجوازات كان عيب
// بيخلّي التطبيق يبان إعلان حكومي.
import { arDate } from './dateFormat.js'

const dayMs = 86400000
export const SOURCE_CAP = 4
export const DEVOTIONAL_EVERY = 5
export const STALE_READ_DAYS = 30

const ordinal = date => Math.floor(Date.parse(date + 'T00:00:00Z') / dayMs)

// سقف ٤ من نفس الصفحة، بترتيب الديك نفسه، فالسقف بيقطع نفس البطاقات كل مرة وما بيتغيّرش من يوم ليوم.
export function rotationPool(deck, cap = SOURCE_CAP) {
  const used = new Map()
  const out = []
  for (const card of deck || []) {
    const key = card?.source || card?.id
    const seen = used.get(key) || 0
    if (seen >= cap) continue
    used.set(key, seen + 1)
    out.push(card)
  }
  return interleaveFamilies(out)
}

// عائلة البطاقة: «doc-…» أوراق مطلوبة، «fee-…» رسوم، «quran-…» آية. الديك مرتّب عائلة ورا عائلة،
// فالدورة كانت بتطلّع ٢٥ يوم ورا بعض كلهم «الأوراق المطلوبة»: معرّفات مختلفة وشكل واحد. التبادل ده
// بيوزّع العائلات بالتبادل مع الحفاظ على ترتيب كل عائلة جواها، فكل يوم لسه ثابت ومحسوب من التاريخ.
export const cardFamily = card => String(card?.id || '').split('-')[0] || String(card?.source || 'other')

export function interleaveFamilies(cards) {
  const list = (cards || []).filter(Boolean)
  const groups = new Map()
  for (const card of list) {
    const key = cardFamily(card)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(card)
  }
  const families = [...groups.entries()].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1))
  // العائلة الأكبر بتتوزّع في الفراغات اللي بين العائلات الصغيرة بنفس المسافة، والفراغ بياخد بطاقة أو
  // اتنين على حسب نصيبه. كده مفيش عائلة بتعدّي بطاقتين ورا بعض حتى لو هي تلتين الديك (85 ورقة من 129)،
  // وترتيب كل عائلة جواها زي ما هو، والدورة ثابتة لأن الحساب كله أرقام مش عشوائية.
  const spread = (remaining) => {
    if (remaining.length <= 1) return remaining.length ? remaining[0][1].slice() : []
    const [largest, ...rest] = remaining
    const restCards = spread(rest)
    const gaps = restCards.length + 1
    const out = []
    let used = 0
    for (let gap = 0; gap < gaps; gap += 1) {
      const target = Math.round(((gap + 1) * largest[1].length) / gaps)
      while (used < target) out.push(largest[1][used++])
      if (gap < restCards.length) out.push(restCards[gap])
    }
    return out
  }
  return spread(families)
}

export const isDevotional = card => card?.kind === 'devotional'

// قرار أحمد، 10 ديسمبر (بند 10): أربعة أيام من كل خمسة بطاقة دينية من المصحف أو الأذكار، ويوم واحد
// بطاقة خدمة. قبل كده كانت النسبة معكوسة (يوم قرآن من كل خمسة)، فالكارت اللي المستخدم بيفتحه كل يوم
// كان ورقة مطلوبة أو رسم. النسبة بتتحسب من رقم اليوم مش من طول الديك، فمهما كبر الديك أو صغر تفضل
// أربعة من خمسة.
export function isDevotionalDay(day, every = DEVOTIONAL_EVERY) {
  const index = ordinal(day)
  if (!Number.isFinite(index)) return false
  return ((index % every) + every) % every !== every - 1
}

export const PERSONAL_EVERY = 14

// بطاقة المستخدم (ورق ناقص، مصروف الشهر، هدف قريب) أقرب بطاقة له، بس مش كل يوم. قبل كده كانت بتحل
// محل الدورة في كل يوم عادي، فأي حد عنده بطاقة واحدة كان بيشوف نفس البطاقة أيام ورا بعض — وده بالظبط
// اللي الوعد «كل يوم بطاقة جديدة» بيمنعه. بقت تيجي مرة كل PERSONAL_EVERY يوم معلومات، والديك بيمشي
// في باقي الأيام من غير ما يقفز بطاقة.
export function pickRotationCard(day, pool, personal = []) {
  const index = ordinal(day)
  if (!Number.isFinite(index)) return null
  const list = (pool || []).filter(Boolean)
  const devotional = list.filter(isDevotional)
  const information = list.filter(card => !isDevotional(card))
  const mine = (personal || []).filter(Boolean)
  // عدّاد لكل نوع: أيام الخدمة اللي عدّت، وأيام البطاقة الدينية اللي عدّت. الاتنين محسوبين من رقم اليوم.
  const serviceDays = Math.floor(index / DEVOTIONAL_EVERY)
  const devotionalIndex = index - serviceDays
  const informationIndex = serviceDays
  // لما الدورة تبقى آيات ونصايح بس (بطاقة اليوم مش أخبار) مفيش أيام خدمة، فاليوم بيمشي في الدورة واحدة
  // واحدة. من غير ده يوم الخدمة بيرجع لـindex % الطول وبيلاقي نفس بطاقة اليوم اللي قبله.
  if (isDevotionalDay(day) && devotional.length) {
    return devotional[(information.length ? devotionalIndex : index) % devotional.length]
  }
  // يوم قرآن ومفيش آيات في الدورة (ديك قديم أو كتالوج مسقوف طلع منه القرآن): اليوم ما يقفش، بنكمل ببطاقة
  // معلومات من نفس اليوم. الاختيار لسه محسوب من رقم اليوم، فكل يوم له بطاقته.
  if (mine.length && informationIndex % PERSONAL_EVERY === PERSONAL_EVERY - 1) {
    return mine[Math.floor(informationIndex / PERSONAL_EVERY) % mine.length]
  }
  if (information.length) {
    // أيام المعلومات اللي فاتت من غير أيام بطاقة المستخدم، عشان الديك ما يقفزش بطاقة كل مرة.
    const deckIndex = informationIndex - (mine.length ? Math.floor((informationIndex + 1) / PERSONAL_EVERY) : 0)
    return information[((deckIndex % information.length) + information.length) % information.length]
  }
  if (mine.length) return mine[informationIndex % mine.length]
  // دورة كلها آيات ونصايح (بطاقة اليوم مش أخبار): اليوم بيلف على البطاقات واحدة واحدة. الحساب القديم
  // كان بياخد devotionalIndex اللي بيتغيّر كل خمسة أيام، فالبطاقة كانت بتتكرر خمس أيام ورا بعض.
  return devotional.length ? devotional[((index % devotional.length) + devotional.length) % devotional.length] : null
}

export function readAgeDays(verifiedOn, today) {
  const a = ordinal(String(verifiedOn || ''))
  const b = ordinal(String(today || ''))
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null
  return b - a
}

// الرقم بيفضل على البطاقة، وتاريخ قراءته معاه. اللي بيتغيّر لما القراءة تعدّي ٣٠ يوم إن السطر بيقول
// «آخر قراءة» بدل «قراءة» — تنبيه ظاهر، مش تحويل البطاقة لصفحة من غير رقم.
export function isStaleRead(verifiedOn, today, limit = STALE_READ_DAYS) {
  const age = readAgeDays(verifiedOn, today)
  return age !== null && age > limit
}

export function readLabel(verifiedOn, today, limit = STALE_READ_DAYS) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(verifiedOn || ''))) return ''
  // اليوم اللي الصفحة اتقرت فيه بيتكتب بكلام («27 نوفمبر 2026»)، زي كل يوم على شاشة في التطبيق.
  return `${isStaleRead(verifiedOn, today, limit) ? 'آخر قراءة' : 'قراءة'} ${arDate(verifiedOn)}`
}

export function withReadLabel(card, today, limit = STALE_READ_DAYS) {
  if (!card) return card
  const label = readLabel(card.verifiedOn, today, limit)
  if (!label || !card.sourceName) return card
  return { ...card, attribution: `${card.sourceName} · ${label}`, readStale: isStaleRead(card.verifiedOn, today, limit) }
}
