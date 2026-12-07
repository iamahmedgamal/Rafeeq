// The seven content kinds that the publisher validates and the screens render, and that no dashboard screen wrote
// until now. This module holds the section table and the two pure helpers the editor and its test share: turning a
// stored item into the editor's fields, and turning the fields back into an item for upsertContentItem.
//
// Two shapes are not free choices, they come from src/utils/appContent.js:
// - officialSource is keyed by itemId, and an itemId has to pass SAFE_ID (/^[A-Za-z0-9_-]{1,64}$/), which a domain
//   with dots cannot. The merge reads the domain from patch.domain, so the itemId is a slug and the domain travels
//   in the patch.
// - officialSource, the two Nile bus kinds, vaccine evidence and holiday rows are refused without an https sourceUrl
//   and a sourceDate; holiday rows must come from a .gov.eg host and vaccine notes from edaegypt.gov.eg. Only the
//   independence banner and the social links are our own copy, and those take no source.
import {NILE_BUS} from '../data/nileBus.js'
import {VACCINE_EVIDENCE} from '../data/vaccineEvidence.js'
import {HOLIDAYS_2026_REST,HOLIDAYS_2027} from '../data/egyptHolidays.js'
import {OFFICIAL_SOURCE_DEFAULTS,SOCIAL_PROFILE_DEFAULTS} from '../data/publishedAreaDefaults.js'
import {INDEPENDENCE_TEXT_AR,INDEPENDENCE_TEXT_EN,INDEPENDENCE_SHORT_AR,INDEPENDENCE_SHORT_EN,INDEPENDENCE_CHECK_AR,INDEPENDENCE_CHECK_EN} from '../utils/independenceText.js'

const HOLIDAY_ROWS=[...HOLIDAYS_2026_REST,...HOLIDAYS_2027]
const sourceSlug=domain=>'os-'+String(domain).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')
export const ORPHAN_SOURCE_HINTS={officialSource:'رابط الجهة اللي بتأكد الاسم الرسمي.',nileBusRoute:'رابط صحفي أو رسمي يثبت المواعيد.',nileBusNotice:'رابط يثبت الملاحظة.',vaccineEvidenceNote:'لازم يكون من edaegypt.gov.eg.',holidayRow:'لازم يكون من موقع حكومي .gov.eg.'}
export const ORPHAN_SECTIONS=[
  {
    kind:'independenceText',title:'بانر الاستقلال',sourced:false,
    note:'النص اللي بيقول إن رفيق تطبيق مستقل. مفيش مصدر مطلوب لأنه كلام عن التطبيق نفسه، مش ادعاء عن جهة خارجية.',
    rows:[{id:'main',label:'النص المعروض'}],
    shipped:{main:{textAr:INDEPENDENCE_TEXT_AR,textEn:INDEPENDENCE_TEXT_EN,shortAr:INDEPENDENCE_SHORT_AR,shortEn:INDEPENDENCE_SHORT_EN,checkAr:INDEPENDENCE_CHECK_AR,checkEn:INDEPENDENCE_CHECK_EN}},
    fields:[['textAr','النص العربي','area'],['textEn','النص الإنجليزي','area'],['shortAr','المختصر العربي','area'],['shortEn','المختصر الإنجليزي','area'],['checkAr','سطر المراجعة العربي','area'],['checkEn','سطر المراجعة الإنجليزي','area']]
  },
  {
    kind:'officialSource',title:'قائمة المصادر الرسمية',sourced:true,
    note:'اسم كل جهة زي ما يظهر في قائمة المصادر. النطاق نفسه هو الهوية ومش بيتغير من هنا. الناشر بيطلب مصدر على أي تعديل في القائمة، فالمصدر إجباري هنا كمان.',
    rows:OFFICIAL_SOURCE_DEFAULTS.map(([domain,name,nameEn])=>({id:domain,itemId:sourceSlug(domain),patch:{domain},label:domain})),
    shipped:Object.fromEntries(OFFICIAL_SOURCE_DEFAULTS.map(([domain,name,nameEn])=>[domain,{name,nameEn}])),
    fields:[['name','الاسم العربي','text'],['nameEn','الاسم الإنجليزي','text']]
  },
  {
    kind:'socialLink',title:'روابط حسابات رفيق',sourced:false,
    note:'الرابط اللي بيظهر في الملف الشخصي لكل حساب. الاسم هو الهوية، فتغييره هنا بيعمل رابط جديد مش بيعدّل القديم، عشان كده الاسم مش من الحقول.',
    rows:SOCIAL_PROFILE_DEFAULTS.map(row=>({id:row.name,label:row.name})),
    shipped:Object.fromEntries(SOCIAL_PROFILE_DEFAULTS.map(row=>[row.name,{url:row.url}])),
    fields:[['url','الرابط','text']]
  },
  {
    kind:'nileBusRoute',title:'الأتوبيس النهري: نصوص الرحلات',sourced:true,
    note:'نصوص القيام والعودة والمدة للرحلات الموجودة. الأجرة مش في البيانات أصلًا ومش بتتعدل من هنا.',
    rows:(NILE_BUS.routes||[]).map(route=>({id:route.id,label:route.from+' ← '+route.to})),
    shipped:Object.fromEntries((NILE_BUS.routes||[]).map(route=>[route.id,{departs:route.departs,returns:route.returns||'',duration:route.duration||''}])),
    fields:[['departs','القيام','area'],['returns','العودة','area'],['duration','المدة','area']]
  },
  {
    kind:'nileBusNotice',title:'الأتوبيس النهري: الملاحظة',sourced:true,
    note:'الملاحظة والتحذيرات اللي بتظهر مع كارت الأتوبيس النهري.',
    rows:[{id:'main',label:'الملاحظة المعروضة'}],
    shipped:{main:{note:NILE_BUS.note||'',caveats:NILE_BUS.caveats||''}},
    fields:[['note','الملاحظة','area'],['caveats','التحذيرات','area']]
  },
  {
    kind:'vaccineEvidenceNote',title:'ملاحظات دليل التطعيمات',sourced:true,
    note:'الملخص والحدود لكل تطعيم اختياري موجود. المصدر لازم يكون من موقع هيئة الدواء المصرية.',
    rows:Object.keys(VACCINE_EVIDENCE).map(key=>({id:key,label:VACCINE_EVIDENCE[key].title||key})),
    shipped:Object.fromEntries(Object.entries(VACCINE_EVIDENCE).map(([key,row])=>[key,{summary:row.summary||'',limit:row.limit||''}])),
    fields:[['summary','الملخص','area'],['limit','الحدود','area']]
  },
  {
    kind:'holidayRow',title:'الإجازات الرسمية: الصفوف الموجودة',sourced:true,
    note:'اسم الإجازة وملاحظتها وحالة الإغلاق. التاريخ هو الهوية، والإضافة مش من هنا: إضافة إجازة قرار مجلس وزراء.',
    rows:HOLIDAY_ROWS.map(row=>({id:row.date,label:row.date+' · '+row.name})),
    shipped:Object.fromEntries(HOLIDAY_ROWS.map(row=>[row.date,{name:row.name,note:row.note||'',closes:row.closes}])),
    fields:[['name','الاسم','text'],['note','ملاحظة','text'],['closes','الإغلاق','choice:expected,confirmed']]
  }
]
export const orphanSection=kind=>ORPHAN_SECTIONS.find(section=>section.kind===kind)
export const orphanRow=(section,rowId)=>section.rows.find(row=>row.id===rowId)||section.rows[0]
export function orphanStored(items,kind,rowId){
  const spec=orphanSection(kind)
  if(!spec)return undefined
  const row=orphanRow(spec,rowId)
  return (items||[]).find(item=>item.kind===kind&&item.itemId===(row.itemId||row.id))
}
export function orphanForm(section,rowId,items){
  const row=orphanRow(section,rowId)
  const stored=orphanStored(items,section.kind,row.id)
  const base=section.shipped?.[row.id]||{}
  const patch=stored?.patch||{}
  const form={}
  for(const [key] of section.fields)form[key]=patch[key]!==undefined?String(patch[key]):String(base[key]??'')
  form.sourceUrl=stored?.sourceUrl||''
  form.sourceDate=stored?.sourceDate||''
  return form
}
export function orphanItem(section,rowId,form){
  const row=orphanRow(section,rowId)
  const patch={...(row.patch||{})}
  for(const [key] of section.fields){const value=String(form?.[key]??'').trim();if(value)patch[key]=value}
  const item={kind:section.kind,itemId:row.itemId||row.id,patch}
  if(section.sourced){item.sourceUrl=String(form?.sourceUrl??'').trim();item.sourceDate=String(form?.sourceDate??'').trim()}
  return item
}
