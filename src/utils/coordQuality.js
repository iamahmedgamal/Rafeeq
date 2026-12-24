import {hasCatalogCoordinates} from './catalogBrowse.js'
import {isValidHttpsUrl} from './dataValidation.js'
import {COORD_QUALITY_OVERRIDES} from '../data/coordQualityOverrides.js'
import {PUBLISHED_POINTS} from '../data/publishedPoints.js'
import {OFFICIAL_POINTS} from '../data/officialPoints.js'

// درجة دقة الموقع: القيمة اللي جاية من ملف الإحداثيات (coord_quality) لو موجودة،
// وإلا تتشتق من الحقول اللي المكان بيحملها أصلاً (coordinatesVerified + coordinateSourceUrl).
export const QUALITY={EXACT:'exact',AREA:'area',GOVERNORATE:'governorate',NONE:'none'}
export const CATEGORY={OFFICIAL:'official',COMMUNITY:'community',APPROXIMATE:'approximate',MISSING:'missing'}

const COMMUNITY_HOSTS=/^(?:[a-z0-9-]+\.)*openstreetmap\.org$|^(?:[a-z0-9-]+\.)*wikimapia\.org$/i

function hostOf(url){
  try{return new URL(url).hostname.replace(/^www\./,'')}catch{return ''}
}

// نقطة منشورة لمكتب مالوش lat/lng في الداتا. مفتاحها id الصف، وكل نقطة معاها رابط مصدرها.
export function publishedPoint(id){return OFFICIAL_POINTS[id]||PUBLISHED_POINTS[id]||null}

// نقطة الصف: النقطة المنشورة أولاً زي ما كانت، وإلا إحداثي الصف نفسه لو جايّ بمصدره.
// الدليل بقى فيه صفوف بإحداثي رسمي منقول من ملف المصادر الرسمية، والشاشة كانت بتقرا الدبوس من خريطة
// تانية مش من الصف، فالصف اللي إحداثيه في السطر كان بيتعرض بلا دبوس.
export function rowPoint(row){
  const p=publishedPoint(row?.id)
  if(p)return p
  return hasCatalogCoordinates(row)?{lat:Number(row.lat),lng:Number(row.lng),q:'exact',c:'official',src:row.coordinateSourceUrl||''}:null
}

// الإحداثي اللي الشاشة تستخدمه: إحداثي الصف نفسه لو موجود، وإلا النقطة المنشورة، وإلا مفيش.
export function resolvePlaceCoordinates(place){
  if(hasCatalogCoordinates(place))return {lat:Number(place.lat),lng:Number(place.lng),sourceUrl:place.coordinateSourceUrl||''}
  const p=publishedPoint(place?.id)
  return p?{lat:p.lat,lng:p.lng,sourceUrl:p.src}:null
}

export function placeQuality(place){
  const override=COORD_QUALITY_OVERRIDES[place?.id]||null
  const point=publishedPoint(place?.id)
  // النقطة المنشورة بتوصف الإحداثي اللي بيتعرض، فدرجتها هي اللي تتحسب قبل درجة صف الملف
  const explicit=String(place?.coord_quality||point?.q||override?.q||'').toLowerCase()
  const explicitCat=place?.category||point?.c||override?.c||''
  // صف من غير إحداثي في داتا التطبيق = مفيش موقع، حتى لو الملف المتحقق بيقول exact:
  // درجة الدقة بتقول عن نقطة، ومفيش نقطة تتحط على الخريطة هنا.
  if(!resolvePlaceCoordinates(place))return {quality:QUALITY.NONE,category:normalizeCategory(explicitCat,QUALITY.NONE)}
  if(explicit===QUALITY.EXACT||explicit===QUALITY.AREA){
    return {quality:explicit,category:normalizeCategory(explicitCat,explicit)}
  }
  const verified=place?.coordinatesVerified===true&&isValidHttpsUrl(place?.coordinateSourceUrl)
  if(verified){
    const community=COMMUNITY_HOSTS.test(hostOf(place.coordinateSourceUrl))
    return {quality:QUALITY.EXACT,category:community?CATEGORY.COMMUNITY:CATEGORY.OFFICIAL}
  }
  return {quality:QUALITY.AREA,category:CATEGORY.APPROXIMATE}
}

function normalizeCategory(value,quality){
  const v=String(value||'').toLowerCase()
  if(Object.values(CATEGORY).includes(v))return v
  if(quality===QUALITY.NONE)return CATEGORY.MISSING
  return CATEGORY.APPROXIMATE
}

/**
 * الشكل الوحيد اللي الشاشة بتقراه:
 *   mapMode pin    → دبوس عادي (رسمي أو معلّم «غير رسمي»)
 *   mapMode area   → منطقة، مش نقطة (مفيش اتجاهات لباب المكان)
 *   mapMode hidden → مفيش نقطة خالص، مايتحطش على الخريطة
 */
export function resolveLocationDisplay(place){
  const {quality,category}=placeQuality(place)
  if(quality===QUALITY.NONE||quality===QUALITY.GOVERNORATE){
    return {mapMode:'hidden',hasCoordinate:false,areaRadiusMeters:null,quality,category,
      badge:{key:'no-location',label:'الموقع غير معروف',hint:'مفيش إحداثي موثّق للمكان ده، فمش بنعرضه على الخريطة.',tone:'muted'}}
  }
  if(quality===QUALITY.AREA){
    return {mapMode:'area',hasCoordinate:true,areaRadiusMeters:800,quality,category,
      badge:{key:'approximate-area',label:'موقع تقريبي',hint:'النقطة بتحدد المنطقة اللي المكان فيها، مش باب المكان نفسه.',tone:'info'}}
  }
  if(category===CATEGORY.COMMUNITY){
    return {mapMode:'pin',hasCoordinate:true,areaRadiusMeters:null,quality,category,
      badge:{key:'unofficial',label:'غير رسمي',hint:'النقطة دي جاية من بيانات المستخدمين (خريطة مفتوحة)، مش من جهة رسمية.',tone:'warn'}}
  }
  return {mapMode:'pin',hasCoordinate:true,areaRadiusMeters:null,quality,category,
    badge:{key:'exact',label:'موقع دقيق',hint:'النقطة دي من مصدر منشور للمكان نفسه.',tone:'ok'}}
}

export function locationFootnote(place,areaLabel,lang='ar'){
  const display=resolveLocationDisplay(place)
  const en=lang==='en'
  if(!display.hasCoordinate)return en
    ?`No known location${areaLabel?` — showing the governorate/area only: ${areaLabel}`:''}.`
    :`مفيش موقع معروف${areaLabel?` — بنعرض المحافظة/المنطقة بس: ${areaLabel}`:''}.`
  if(display.mapMode==='area')return en
    ?`The marker covers the area${areaLabel?` (${areaLabel})`:''}, not the door of the place.`
    :`الدبوس على المنطقة${areaLabel?` (${areaLabel})`:''}، مش على باب المكان.`
  if(display.badge.key==='unofficial')return en?'Location comes from user-contributed map data, not an official source.':'الموقع من بيانات المستخدمين، مش من جهة رسمية.'
  return en?'Location comes from a published source for the place.':'الموقع من مصدر منشور للمكان.'
}
