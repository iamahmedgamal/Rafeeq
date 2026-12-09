import { useMemo, useState } from 'react'
import { BUILTIN } from '../data/services'
import { serviceOfficialLinks } from '../utils/officialLinks'
import { serviceVisible } from '../utils/playContent'
import { Card, Stat, Button } from './ui'

// What the app puts in front of the person on a service: the authority page, the digital portal, or a public
// directory (psm, khadamatmisr). A directory link is a link the app shows, so the admin must not report that service
// as having nothing. `other` is any remaining https link and is shown, but it is not a reference on its own.
const shownLink = links => links.authority || links.portal || links.directory || links.other || null
const referenceLink = links => links.authority || links.portal || links.directory || null

// Static bundle evidence only: no Firestore requests, no AI and no assertion of live link validity.
export default function GovernmentQuality({lang='ar'}){
  const en=lang==='en',t=(ar,english)=>en?english:ar
  const [view,setView]=useState('play')
  const [expanded,setExpanded]=useState(false)
  const [filter,setFilter]=useState('missing')
  const hiddenCount=useMemo(()=>BUILTIN.filter(row=>!serviceVisible(row,false)).length,[])
  const playCount=useMemo(()=>BUILTIN.filter(row=>serviceVisible(row,false)).length,[])
  const rows=useMemo(()=>BUILTIN.filter(row=>serviceVisible(row,view==='full')).map(row=>{const links=serviceOfficialLinks(row);return {...row,links,shown:shownLink(links),hasReference:!!referenceLink(links)}}),[view])
  const missing=rows.filter(row=>!row.hasReference)
  const listed=(filter==='missing'?missing:rows).slice(0,25)
  return <Card className="mb-4" title={t('جودة البيانات والامتثال','Data quality & compliance')} subtitle={t('المراجع المدمجة فقط · لا تتطلب قراءات Firebase','Bundled references only · zero Firebase reads')} actions={<div className="flex gap-2"><Button size="sm" variant={view==='play'?'primary':'secondary'} onClick={()=>setView('play')}>Play</Button><Button size="sm" variant={view==='full'?'primary':'secondary'} onClick={()=>setView('full')}>APK</Button></div>}>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3"><Stat label={view==='play'?t('سجل خدمة مدمج ظاهر في نسخة Play','Bundled records visible in the Play build'):t('سجل خدمة مدمج في الملف','Bundled records in the file')} value={rows.length}/><Stat label={t('رابط جهة أو بوابة أو دليل عام','Public reference present')} value={rows.length-missing.length}/><Stat label={t('بحاجة لمصدر حكومي','Needs a public reference')} value={missing.length} tone={missing.length?'warn':'brand'}/></div>
    <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">{t(`ملف الخدمات المدمج فيه ${BUILTIN.length} سجل. نسخة Play بتعرض ${playCount} لأن ${hiddenCount} خدمات إرشادات طبية مخفية منها بقاعدة Play، مش نقص في البيانات.`,`The bundled services file has ${BUILTIN.length} records. The Play build shows ${playCount} because ${hiddenCount} medical-guidance services are hidden by the Play rule, not missing data.`)}</p>
    <p className="mt-3 text-xs leading-6 text-slate-600 dark:text-slate-300">{t('وجود رابط لا يعني أنه يعمل أو أنه يؤكد جميع الرسوم. التحقق من المحتوى، ومن البيانات السحابية، وإقرارات Play منفصل.','A link does not establish availability or accuracy. Live content, cloud records and Play declarations require separate checks.')}</p>
    <div className="mt-3 flex flex-wrap gap-2"><a className="inline-flex min-h-11 items-center rounded-xl border border-line px-3 text-xs font-bold text-brand dark:border-night-line dark:text-mint" href={view==='play'?'/official-sources-play.html':'/official-sources.html'} target="_blank" rel="noreferrer">{t('فتح قائمة المراجع','Open reference list')}</a><Button size="sm" onClick={()=>setExpanded(v=>!v)} aria-expanded={expanded}>{expanded?t('إخفاء التفاصيل','Hide details'):t('مراجعة السجلات','Review records')}</Button></div>
    {expanded&&<div className="mt-4 space-y-2"><div className="flex gap-2"><Button size="sm" variant={filter==='missing'?'primary':'secondary'} onClick={()=>setFilter('missing')}>{t('تحتاج مصدرًا','Needs reference')}</Button><Button size="sm" variant={filter==='all'?'primary':'secondary'} onClick={()=>setFilter('all')}>{t('عينة من الكل','Sample of all')}</Button></div>{listed.length?listed.map(row=><div key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3 text-xs dark:border-night-line"><span className="font-semibold">{row.name}</span>{row.shown?<a className="font-bold text-brand underline dark:text-mint" href={row.shown.url} target="_blank" rel="noreferrer">{row.shown.label||t('المصدر','Reference')}</a>:<span className="text-amber-700 dark:text-amber-200">{t('غير متاح','Not available')}</span>}</div>):<p className="text-xs text-slate-500">{t('لا توجد سجلات بهذه الحالة في البيانات المدمجة.','No matching bundled records.')}</p>}</div>}
  </Card>
}
