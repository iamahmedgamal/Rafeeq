import {PLACE_AMBIGUITY} from '../data/placeAmbiguity.js'

// نفس التطبيع اللي اتولدت بيه الخريطة، عشان البحث يوصل لنفس المفتاح.
export function foldPlaceName(value){
  // الترتيب مهم: شيل «موقف/محطة/ميدان» والأقواس من النص الخام الأول، بعدين طبّع الحروف، عشان «محطة» تتشال قبل ما التاء المربوطة تتحول هاء.
  const stripped=String(value ?? '')
    .replace(/^\s*موقف\s+/,'').replace(/^\s*محطة\s+/,'').replace(/^\s*ميدان\s+/,'')
    .replace(/\s*\([^)]*\)\s*/g,' ')
  return stripped.normalize('NFKC').toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g,'')
    .replace(/[أإآٱ]/g,'ا')
    .replace(/ى/g,'ي')
    .replace(/[٠-٩۰-۹]/g,c=>String(c.codePointAt(0)&15))
    .replace(/ة/g,'ه')
    .replace(/\s+/g,' ').trim()
}

export const PLACE_KIND_LABELS={
  metro:'محطة مترو',
  lrt:'محطة قطار كهربائي خفيف',
  monorail_east:'محطة مونوريل شرق النيل',
  monorail_west:'محطة مونوريل غرب النيل',
  brt:'محطة أتوبيس ترددي',
  hub:'موقف ميكروباص',
  busfrom:'نقطة قيام أتوبيس',
  busto:'نقطة وصول أتوبيس',
  train:'محطة قطار',
  yard:'جراج',
  tipfrom:'بداية رحلة مقترحة',
  tipto:'نهاية رحلة مقترحة'
}

export const PLACE_AMBIGUITY_COUNTS=PLACE_AMBIGUITY.counts

const INDEX=new Map(PLACE_AMBIGUITY.entries.map(entry=>[foldPlaceName(entry.name),entry]))

// بيرجّع العقد اللي الاسم ده بيشاور عليها لو أكتر من واحدة، وإلا null. مفيش اختيار فايز هنا: الخريطة بتسجّل الغموض والكارت بيسأل.
export function ambiguityFor(name){
  const entry=INDEX.get(foldPlaceName(name))
  if(!entry)return null
  const kinds=[...new Set(entry.nodes.map(node=>node.kind))]
  return {name:entry.name,variants:entry.variants,kinds,kindsLabeled:kinds.map(kind=>PLACE_KIND_LABELS[kind]||kind),nodes:entry.nodes}
}
