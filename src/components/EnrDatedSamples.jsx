import {isoToDmy} from '../utils/dateFormat'
import {useMemo,useState} from 'react'
import {ENR_DATED_READS as evidence} from '../data/enrDatedReads'
import {catalogSearchKey} from '../utils/catalogBrowse'
import {ENR_SAMPLE_FARES} from '../data/enrSampleFares'

// The portal prints its own codes. They are read from the source and translated here, so the data keeps
// what the booking site actually showed and the screen shows a word a passenger recognises.
const CLASS_AR={'AC 1':'تكييف درجة أولى','AC 2':'تكييف درجة تانية','GA 2':'درجة تانية عادية','AC 3':'تكييف درجة تالتة','PRIMUM':'بريميوم VIP','PRIMUM VIP':'بريميوم VIP'}
const TRAIN_TYPE_AR={'TALGO':'تالجو','Special':'خاص','Third Good Air':'درجة تانية عادية','AC 3':'تكييف درجة تالتة','AC3 Bahri':'تكييف درجة تالتة'}
// The sample read ENR's own station names, some with a final ه instead of ة. The app writes the standard
// spelling everywhere else, so the screen corrects the few names the read spelled its own way.
const PLACE_AR={'القاهره':'القاهرة','الاسكندريه':'الإسكندرية','المنصوره':'المنصورة','الجيزه':'الجيزة','المراغه':'المراغة','كلابشه':'كلابشة'}
const placeAr=s=>PLACE_AR[s]||s
const MONTHS_AR=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر']
// The two sample dates share a month, so the label reads «23 و24 نوفمبر» rather than repeating it twice.
const sampleLabel=list=>{
  const parts=list.map(iso=>/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso||''))).filter(Boolean)
  if(!parts.length)return ''
  const days=parts.map(m=>Number(m[3])).join(' و')
  const months=[...new Set(parts.map(m=>MONTHS_AR[Number(m[2])-1]))].join(' و')
  return `من ${days} ${months}`
}
const typeByNo=new Map(ENR_SAMPLE_FARES.map(row=>[row[2],row[4]]))
const BOOKING_URL='https://obs.enr.gov.eg/o-city/obs/enr/railway/en/booktickets'

export default function EnrDatedSamples(){
  const dates=Object.keys(evidence.dates)
  const [date,setDate]=useState(dates[0]),[route,setRoute]=useState('CAIRO->ALEXANDRIA'),[search,setSearch]=useState(''),[visible,setVisible]=useState(15)
  const groups=evidence.dates[date],routes=Object.keys(groups),selected=groups[route]?route:routes[0]
  const routeLabel=key=>key.split('->').map(s=>placeAr(evidence.stations[s]||s)).join(' ← ')
  const rows=useMemo(()=>groups[selected].filter(row=>!search||catalogSearchKey([row.no,...row.fares.map(f=>f[0])].join(' ')).includes(catalogSearchKey(search))),[groups,selected,search])
  return <section data-testid="enr-dated-observations" className="space-y-3 rounded-3xl border border-line bg-white p-4 text-xs dark:border-night-line dark:bg-night-2">
    <h3 className="text-base font-extrabold text-nile dark:text-white">عينة أسعار قطارات {sampleLabel(dates)}</h3>
    <p className="leading-6 text-slate-600 dark:text-slate-300">اتقرت <bdi>{isoToDmy(evidence.readOn)}</bdi> لرحلات بالتاريخين الموجودين هنا فقط. دي نتائج بحث مسجلة، مش جدول دائم أو سعر حالي أو تأكيد مقاعد. اختلاف النتائج بين يومين أو غياب رقم مش دليل إن خدمة اتلغت. كل الأسعار بالجنيه، لاتجاه واحد وبدون الخدمات الإضافية.</p>
    <div className="rounded-2xl border border-amber-300/70 bg-amber-50/60 px-3 py-2 dark:border-amber-500/30 dark:bg-amber-950/20">
      <p className="font-bold leading-6 text-amber-950 dark:text-amber-100">مفيش جدول حالي هنا، شوف حجز السكة الحديد.</p>
      <a href={BOOKING_URL} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex min-h-10 items-center rounded-xl bg-brand px-3 py-2 font-bold text-white">افتح حجز السكة الحديد</a>
    </div>
    <div className="grid gap-2 sm:grid-cols-2">
      <label className="space-y-1 font-bold"><span>تاريخ الرحلة في العينة</span><select aria-label="تاريخ عينة القطار" value={date} onChange={e=>{setDate(e.target.value);setVisible(15)}} className="block w-full rounded-xl border border-line bg-paper p-2.5 dark:border-night-line dark:bg-night">{dates.map(d=><option key={d} value={d}>{isoToDmy(d)}</option>)}</select></label>
      <label className="space-y-1 font-bold"><span>اتجاه الرحلة</span><select aria-label="اتجاه عينة القطار" value={selected} onChange={e=>{setRoute(e.target.value);setVisible(15)}} className="block w-full min-w-0 rounded-xl border border-line bg-paper p-2.5 dark:border-night-line dark:bg-night">{routes.map(r=><option key={r} value={r}>{routeLabel(r)}</option>)}</select></label>
    </div>
    <input type="search" aria-label="رقم القطار أو كود الدرجة في العينة" value={search} onChange={e=>{setSearch(e.target.value);setVisible(15)}} placeholder="رقم القطار أو كود الدرجة، مثل 965 أو تكييف درجة تانية" className="w-full rounded-xl border border-line bg-paper p-2.5 dark:border-night-line dark:bg-night"/>
    <p role="status" className="leading-5 text-slate-500 dark:text-slate-400">عرض {Math.min(visible,rows.length)} من {rows.length} نتيجة مسجلة لهذا الاتجاه والتاريخ. رموز الدرجات كما يعرضها المصدر.</p>
    {!rows.length&&<p className="rounded-xl bg-amber-50 p-3 leading-6 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">مفيش تطابق في العينة دي. ده مش دليل إن القطار مش بيشتغل، راجع الحجز لتاريخ سفرك.</p>}
    {rows.slice(0,visible).map(row=>{
      const candidate=evidence.stopLists23[`${row.no}|${selected}`]
      const stops=candidate?.fromDate===row.dep?candidate:null
      return <article key={date+selected+row.no+row.dep} className="space-y-2 rounded-2xl border border-line bg-paper p-3 leading-6 dark:border-night-line dark:bg-night">
        <h4 className="font-extrabold text-brand dark:text-mint">قطار <bdi>{row.no}</bdi>{typeByNo.get(row.no)?` · ${TRAIN_TYPE_AR[typeByNo.get(row.no)]||typeByNo.get(row.no)}`:''} · {routeLabel(selected)}</h4>
        <p>قيام <bdi>{row.dep.slice(11,16)}</bdi> يوم <bdi>{isoToDmy(row.dep.slice(0,10))}</bdi><br/>وصول <bdi>{row.arr.slice(11,16)}</bdi> يوم <bdi>{isoToDmy(row.arr.slice(0,10))}</bdi></p>
        <p className="font-bold">{row.fares.map(([label,fare],i)=><span key={label}>{i>0&&' · '}<bdi>{CLASS_AR[label]||label}: {Number(fare).toLocaleString('en-US')}</bdi> ج.م</span>)}</p>
        {stops&&<details className="rounded-xl border border-line p-2 dark:border-night-line"><summary className="cursor-pointer font-bold">المحطات المقروءة لنفس الاتجاه والتاريخ</summary><p className="mt-2 break-words" dir="ltr">{stops.route.join(' → ')}</p><p className="mt-2 text-slate-500 dark:text-slate-400">الأسماء زي المصدر. مفيش مواعيد وصول وقيام لكل محطة في القراءة دي. «UPPER EGYPT» اسم مصدر، ومش هنحوّله لموقع تخميني.</p></details>}
      </article>
    })}
    {visible<rows.length&&<button type="button" onClick={()=>setVisible(v=>v+15)} className="min-h-10 w-full rounded-xl bg-brand px-3 py-2 font-bold text-white">عرض نتائج أكتر من العينة ({rows.length-visible})</button>}
    <a href={evidence.source} target="_blank" rel="noreferrer" className="inline-block min-h-10 py-2 font-bold text-brand underline dark:text-mint">راجع التاريخ والدرجة والسعر النهائي في موقع الحجز الرسمي</a>
  </section>
}
