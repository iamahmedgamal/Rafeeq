import {isoToDmy,todayIso} from '../utils/dateFormat'
import {durationAr,minutesBetween} from '../utils/durationAr'
import {dmyAge} from '../utils/readAge'
import {useEffect,useMemo,useRef,useState} from 'react'
import {ENR_DATED_READS as evidence} from '../data/enrDatedReads'
import {catalogSearchKey,trainDeparturePeriod} from '../utils/catalogBrowse'
import {ENR_SAMPLE_FARES} from '../data/enrSampleFares'
import {arabicCount, STATION_COUNT} from '../utils/arabicCount'
import EnrSeatCheck from './EnrSeatCheck'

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
  // The year goes with it: a day and a month on their own read as this month's, which is how a read from
  // last month went on looking like a timetable.
  const years=[...new Set(parts.map(m=>m[1]))].join(' و')
  return `من ${days} ${months} ${years}`
}
const typeByNo=new Map(ENR_SAMPLE_FARES.map(row=>[row[2],row[4]]))
// The class chips are written in the app's words, the read carries ENR's codes. Each chip is matched to the
// codes it actually means, so a filter never hides a train it should show. «نوم» has no recorded row here.
const CLASS_FILTERS={
  'تالجو':row=>typeByNo.get(row.no)==='TALGO',
  'VIP':row=>row.fares.some(([label])=>label==='PRIMUM'),
  'PRIMUM VIP':row=>row.fares.some(([label])=>label==='PRIMUM'),
  'ثالثة مكيفة':row=>row.fares.some(([label])=>label==='AC 3'),
  'مكيف':row=>row.fares.some(([label])=>label==='AC 2'),
  'تهوية':row=>row.fares.some(([label])=>label==='GA 2'),
  'نوم':()=>false
}
const BOOKING_URL='https://obs.enr.gov.eg/o-city/obs/enr/railway/en/booktickets'

// `today` pins the day the split is made on so a test can hold it still; the screen always uses the phone's day.
export default function EnrDatedSamples({period='all',klass='all',sort='time',focusStation='',fromName='',toName='',today}={}){
  const dates=Object.keys(evidence.dates)
  const pairs=useMemo(()=>dates.flatMap(d=>Object.keys(evidence.dates[d])),[dates])
  const stationName=s=>placeAr(evidence.stations[s]||s)
  const froms=[...new Set(pairs.map(p=>p.split('->')[0]))]
  const destsFor=f=>[...new Set(pairs.filter(p=>p.split('->')[0]===f).map(p=>p.split('->')[1]))]
  // The route comes from the tab's one search box. The read's own keys are not the booking site's names, so the
  // name is matched against the stations the read recorded; a name it never recorded leaves the read on its own
  // default route and says nothing about a station it cannot show.
  const keyFor=(name,keys)=>{
    const wanted=catalogSearchKey(name||'')
    if(!wanted)return ''
    return keys.find(k=>{const n=catalogSearchKey(stationName(k));return !!n&&(n===wanted||n.includes(wanted)||wanted.includes(n))})||''
  }
  const [fromKeyState,setFromKey]=useState(froms[0])
  const routedFrom=keyFor(fromName,froms)
  const fromKey=routedFrom||fromKeyState
  const dests=destsFor(fromKey)
  const [toKey,setToKey]=useState(dests[0])
  const routedTo=keyFor(toName,dests)
  const to=routedTo||(dests.includes(toKey)?toKey:dests[0])
  const [search,setSearch]=useState(''),[visible,setVisible]=useState(15),[sheet,setSheet]=useState(null),[q,setQ]=useState('')
  // Same control as the metro sheet: it opens at a usable height and drags to the full screen.
  const [sheetTall,setSheetTall]=useState(false)
  const sortBy=sort
  const sheetDrag=useRef(null)
  // The passenger picks a boarding station and an alighting station, the same way the metro tab works.
  // The pair is the direction: no direction list to read, and no date to pick before anything shows.
  const routeKey=`${fromKey}->${to}`
  const all=useMemo(()=>dates.flatMap(d=>(evidence.dates[d][routeKey]||[]).map(row=>({row,date:d}))),[dates,routeKey])
  const minFare=row=>Math.min(...row.fares.map(([,fare])=>Number(fare)))
  const filtered=useMemo(()=>{
    const classOk=CLASS_FILTERS[klass]||(()=>true)
    const kept=all.filter(({row})=>(period==='all'||trainDeparturePeriod(row.dep.slice(11,16))===period)&&classOk(row)&&(!search||catalogSearchKey([row.no,...row.fares.map(f=>f[0])].join(' ')).includes(catalogSearchKey(search))))
    // Cheapest first is the order a passenger uses when the price is the question; otherwise the list stays
    // in the order the trips leave, which is the order the read returned them in.
    return sortBy==='cheap'?[...kept].sort((a,b)=>minFare(a.row)-minFare(b.row)):kept
  },[all,search,period,klass,sortBy])
  // A trip whose day has gone cannot be taken, so it is not offered as one: the list leads with the trips
  // ahead, and the past readings are kept whole and folded into a closed block at the end of the section.
  const day=today||todayIso()
  const aheadAll=useMemo(()=>all.filter(r=>r.date>=day),[all,day])
  const goneAll=useMemo(()=>all.filter(r=>r.date<day),[all,day])
  // `rows` is what the section lists: the filtered trips still ahead of the day. The filtered past ones are
  // kept in `rowsGone` and shown closed at the end.
  const rows=filtered.filter(r=>r.date>=day)
  const rowsGone=filtered.filter(r=>r.date<day)
  // One card for both lists: a trip still ahead of the day, and a past reading shown for review. The only
  // difference is the heading colour, so the two can never drift apart in what they print.
  const renderCard=({row},keyPrefix='')=>{
      const candidate=evidence.stopLists23[`${row.no}|${routeKey}`]
      const stops=candidate?.fromDate===row.dep?candidate:null
      const tripMinutes=minutesBetween(row.dep,row.arr)
      return <article key={keyPrefix+routeKey+row.no+row.dep} className="space-y-2 rounded-2xl border border-line bg-paper p-3 leading-6 dark:border-night-line dark:bg-night">
        <h4 className="font-extrabold text-brand dark:text-mint">قطار <bdi>{row.no}</bdi>{typeByNo.get(row.no)?` · ${TRAIN_TYPE_AR[typeByNo.get(row.no)]||typeByNo.get(row.no)}`:''} · {stationName(fromKey)} ← {stationName(to)}{stops?` · ${arabicCount(stops.route.length,STATION_COUNT)}`:""}</h4>
        <p>قيام <bdi>{row.dep.slice(11,16)}</bdi> يوم <bdi>{isoToDmy(row.dep.slice(0,10))}</bdi><br/>وصول <bdi>{row.arr.slice(11,16)}</bdi> يوم <bdi>{isoToDmy(row.arr.slice(0,10))}</bdi>{durationAr(tripMinutes)?<> · المدة <bdi>{durationAr(tripMinutes)}</bdi></>:null}</p>
        <p className="font-bold">{row.fares.map(([label,fare],i)=><span key={label}>{i>0&&' · '}<bdi>{CLASS_AR[label]||label}: {Number(fare).toLocaleString('en-US')}</bdi> ج.م</span>)}</p>
        {stops&&<details className="rounded-xl border border-line p-2 dark:border-night-line"><summary className="cursor-pointer font-bold">محطات القطار في القراءة دي</summary><p className="mt-2 break-words" dir="ltr">{stops.route.join(' → ')}</p><p className="mt-2 text-slate-500 dark:text-slate-400">الأسماء زي المصدر. مفيش مواعيد وصول وقيام لكل محطة في القراءة دي. «UPPER EGYPT» اسم مصدر، ومش هنحوّله لموقع تخميني.</p></details>}
        <EnrSeatCheck train={{no:row.no}} from={fromKey} to={to} cardDate={row.dep.slice(0,10)}/>
      </article>  }

  const pickFrom=k=>{const ds=destsFor(k);setFromKey(k);if(!ds.includes(to))setToKey(ds[0]);setVisible(15);setSheet(null)}
  const pickTo=k=>{setToKey(k);setVisible(15);setSheet(null)}
  // A station picked in the global search arrives as a name. It becomes the boarding station when the read has
  // trips from it, and the alighting station when it is only a destination, so the search lands on real trips.
  // The search writes a long name («محطة قطار المنصورة») and the read keeps a short one («المنصورة»), so the
  // match accepts either direction instead of demanding the two spellings be identical.
  useEffect(()=>{
    const q=catalogSearchKey(focusStation||'')
    if(!q)return
    const matches=k=>{const n=catalogSearchKey(stationName(k));return !!n&&(q===n||q.includes(n)||n.includes(q))}
    const origin=froms.find(matches)
    if(origin){pickFrom(origin);return}
    const destination=pairs.map(p=>p.split('->')[1]).find(matches)
    if(destination)pickTo(destination)
  },[focusStation])
  const sheetList=(sheet==='from'?froms:dests).filter(k=>!q.trim()||catalogSearchKey(stationName(k)).includes(catalogSearchKey(q)))
  const stationButton=(kind,value)=>(
    <button type="button" onClick={()=>{setQ('');setSheet(kind)}} className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-paper px-3 py-2 text-start dark:border-night-line dark:bg-night">
      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{kind==='from'?'محطة الركوب':'محطة النزول'}</span>
      <span className="truncate font-extrabold text-nile dark:text-white">{stationName(value)}</span>
    </button>
  )
  return <>
  <section data-testid="enr-dated-observations" className="space-y-3 rounded-3xl border border-line bg-white p-4 text-xs dark:border-night-line dark:bg-night-2">
    <h3 className="text-base font-extrabold text-nile dark:text-white">أسعار قطارات من موقع الحجز {sampleLabel(dates)}</h3>
    <p className="leading-6 text-slate-600 dark:text-slate-300">رحلات مسجلة من موقع حجز السكة الحديد، اتقرت <bdi>{dmyAge(evidence.readOn)}</bdi>. الدرجات المتاحة بتختلف من يوم ليوم، والسعر هنا هو اللي كان معروض في اليوم اللي جنبه، وبدون الخدمات الإضافية.</p>
    <input type="search" aria-label="رقم القطار أو كود الدرجة" value={search} onChange={e=>{setSearch(e.target.value);setVisible(15)}} placeholder="رقم القطار أو كود الدرجة، مثل 965 أو تكييف درجة تانية" className="w-full rounded-xl border border-line bg-paper p-2.5 dark:border-night-line dark:bg-night"/>
    {goneAll.length>0&&<p role="note" className="rounded-xl bg-amber-50 p-3 leading-6 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">في القراءة دي <bdi>{goneAll.length}</bdi> رحلة عدّى ميعادها، وشيلناها من القايمة ومقفولة تحت في آخر القسم. القايمة اللي فوق للرحلات اللي لسه جاية بس.</p>}
    <p role="status" className="leading-5 text-slate-500 dark:text-slate-400">عرض {Math.min(visible,rows.length)} من {rows.length} رحلة مسجلة لهذا الاتجاه. الدرجات مكتوبة بالعربي زي ما الراكب بيشوفها في الحجز.</p>
    {!rows.length&&aheadAll.length>0&&<p className="rounded-xl bg-amber-50 p-3 leading-6 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">مفيش رحلات مطابقة للفلاتر دي في القراءة. جرّب فلتر تاني أو محطة تانية، أو راجع الحجز لتاريخ سفرك.</p>}
    {rows.slice(0,visible).map(r=>renderCard(r))}
    {visible<rows.length&&<button type="button" onClick={()=>setVisible(v=>v+15)} className="min-h-10 w-full rounded-xl bg-brand px-3 py-2 font-bold text-white">عرض رحلات أكتر ({rows.length-visible})</button>}
    {!aheadAll.length&&<p role="note" className="rounded-xl bg-amber-50 p-3 leading-6 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">مفيش رحلات لسه جاية في القراءة دي، كل اللي فيها أيامه عدّت. الحجز اللي تحت بيوديك على الموقع نفسه تحجز منه لتاريخ سفرك.</p>}
    {rowsGone.length>0&&<details className="rounded-xl border border-line p-2 dark:border-night-line"><summary className="cursor-pointer font-bold text-slate-600 dark:text-slate-300">رحلات فاتت في القراءة دي ({rowsGone.length})</summary>
      <p className="mt-1 leading-5 text-slate-500 dark:text-slate-400">دي مواعيد أيام عدّت، مكتوبة زي ما القراءة سجلتها. مش رحلات تقدر تحجزها، وبنعرضها للمراجعة بس.</p>
      <div className="mt-2 space-y-2">{rowsGone.map(r=>renderCard(r,'gone'))}</div>
    </details>}
    <p className="text-center leading-6 text-amber-800 dark:text-amber-200">مفيش جدول حالي هنا. <a href={BOOKING_URL} target="_blank" rel="noreferrer" className="font-bold text-brand underline dark:text-mint">افتح حجز السكة الحديد</a></p>
  </section>
  {sheet&&<div onClick={()=>setSheet(null)} className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
    <div role="dialog" aria-modal="true" aria-label={sheet==='from'?'محطة الركوب':'محطة النزول'} onClick={e=>e.stopPropagation()} style={{height:sheetTall?'92vh':'70vh'}} className="rf-sheet-panel flex max-h-[92vh] w-full max-w-md flex-col gap-2 rounded-t-3xl bg-white p-4 text-xs dark:bg-night-2 sm:rounded-3xl">
      <div role="button" tabIndex={0} aria-label="اسحب القائمة لتكبيرها أو تصغيرها"
        onPointerDown={e=>{sheetDrag.current={y:e.clientY}}}
        onPointerMove={e=>{if(!sheetDrag.current)return;const dy=e.clientY-sheetDrag.current.y;if(dy<-40){setSheetTall(true);sheetDrag.current=null}else if(dy>40){setSheetTall(false);sheetDrag.current=null}}}
        onPointerUp={()=>{sheetDrag.current=null}}
        onPointerCancel={()=>{sheetDrag.current=null}}
        onClick={()=>setSheetTall(v=>!v)}
        className="mx-auto mb-1 flex h-6 w-16 shrink-0 cursor-grab touch-none items-center justify-center rounded-full bg-slate-200 dark:bg-night">
        <span className="h-1.5 w-10 rounded-full bg-slate-400 dark:bg-slate-500"/>
      </div>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-nile dark:text-white">{sheet==='from'?'اختر محطة الركوب':'اختر محطة النزول'}</h3>
        <button type="button" onClick={()=>setSheet(null)} className="rounded-xl bg-slate-100 p-1.5 dark:bg-night" aria-label="إغلاق">×</button>
      </div>
      <input autoFocus type="search" aria-label="اسم محطة القطار" value={q} onChange={e=>setQ(e.target.value)} placeholder="اكتب اسم المحطة..." className="w-full rounded-xl border border-line bg-paper px-3 py-2 dark:border-night-line dark:bg-night"/>
      <div className="flex-1 space-y-1 overflow-y-auto">
        {sheetList.map(k=><button type="button" key={k} onClick={()=>{if(sheet==='from')pickFrom(k);else pickTo(k)}} className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-start font-bold hover:bg-slate-50 dark:hover:bg-night">{stationName(k)}</button>)}
        {!sheetList.length&&<p role="status" className="py-4 text-center font-semibold text-slate-500 dark:text-slate-400">مفيش محطة بالاسم ده. جرّب حروف أقل.</p>}
      </div>
    </div>
  </div>}
  </>
}
