import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Minus } from 'lucide-react'
import { linkChanges, linkInventory, sourceReport } from './sourceEvidence.js'

const text='text-xs leading-6 text-slate-600 dark:text-slate-300'
const warn='text-sm font-bold text-amber-900 dark:text-amber-200'
const control='min-h-11 min-w-0 max-w-full cursor-pointer py-2 text-xs font-bold text-nile dark:text-mint'
const sources={
  gold:['الذهب','Gold'],fx:['العملات','Exchange rates'],trains:['القطارات','Trains'],
  transport:['المواصلات','Transport'],prayer:['مواقيت الصلاة','Prayer times'],
  products:['المنتجات','Products'],assistant:['اسأل رفيق','Ask Rafeeq'],government:['الخدمات الحكومية','Government services']
}

export default function SourceWatch({lang,history,translate,services,rows}) {
  const t=(ar,en)=>lang==='en'?en:ar
  const [report,setReport]=useState(null)
  const [changes,setChanges]=useState(null)
  const [error,setError]=useState('')
  const [reading,setReading]=useState(false)
  const [asOf,setAsOf]=useState(Date.now)
  const inventory=linkInventory(services)
  const stale=rows.filter(row=>row.state==='stale').length
  const unverified=rows.filter(row=>row.state==='needs_verification').length
  const date=value=>value?new Date(value).toLocaleString(lang==='en'?'en-GB':'ar-EG-u-nu-latn',{timeZone:'Africa/Cairo',dateStyle:'medium',timeStyle:'short'}):'—'
  const repeated=Object.entries(history).filter(([,v])=>v.consecutive>1)
  async function read(event, kind) {
    const file=event.target.files?.[0]
    event.target.value=''
    if (!file||reading) return
    const compare=kind==='links'
    const update=compare?setChanges:setReport
    setReading(true);setError('');update(null)
    try {
      if (file.size>(compare?262144:32768)) throw Error()
      const raw=JSON.parse(await file.text())
      const now=Date.now()
      const result=compare?linkChanges(raw,inventory.entries):sourceReport(raw,now)
      if (!result) throw Error()
      update(result)
      if (!compare) setAsOf(now)
    } catch { setError(kind) }
    finally { setReading(false) }
  }
  function fileButton(label,kind){
    return <label className="grid min-w-0 gap-1 text-xs font-bold">{label}
      <input type="file" accept=".json,application/json" disabled={reading} onChange={e=>read(e,kind)} className={control}/>
      {error===kind&&<span role="alert" className={warn}>{t('الملف كبير أو الصيغة مش متوافقة. مفيش حاجة اتبعتت.','Oversized or unsupported file. Nothing was sent.')}</span>}
    </label>
  }
  function exportJson(data,filename){
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
    const link=document.createElement('a')
    link.download=filename;link.href=url;link.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  return <section className="min-w-0 rounded-2xl border border-line bg-white p-4 text-sm text-nile dark:border-night-line dark:bg-night-2 dark:text-white">
    <h2 className="font-bold">{t('متابعة مصادر البيانات','Source monitoring')}</h2>
    <p className={text}>{t('مواعيد القاهرة. الشرطة معناها مفيش وقت موثّق.','Cairo time. A dash means no verified timestamp.')}</p>
    {repeated.map(([key,row])=><p key={key} role="status" className={warn}>
      {translate(key)} · {t('فشل متتالي','Consecutive failures')} {row.consecutive}
    </p>)}
    {Object.keys(history).length>0&&<details>
      <summary className={control}>{t('نتائج الفحوصات من وقت فتح الشاشة','Checks during this visit')}</summary>
      {Object.entries(history).map(([key,item])=><div key={key} className="border-t border-line py-2 dark:border-night-line">
        <strong>{translate(key)}</strong>
        <p className={text}>{t('آخر نجاح','Last success')} <bdi>{date(item.pass)}</bdi> · {t('آخر فشل','Last failure')} <bdi>{date(item.fail)}</bdi></p>
      </div>)}
      <p className={text}>{t('فحص العملات فوق بيختبر اتصال مصدر خارجي فقط. حالة تحديث أسعار التطبيق بتظهر من تقرير الأسعار.','The currency probe above tests an external endpoint. The price job report tracks the app feed.')}</p>
    </details>}
    <details className="mt-2 border-t border-line dark:border-night-line">
      <summary className={control}>{t('حالة المصادر من تقرير محفوظ','Saved source report')}</summary>
      <p className={text}>{t('اختار نتيجة مهمة الأسعار بصيغة JSON أو تقرير مطابق للقالب. بنعرض حالة وقت التقرير، من غير طلبات خارجية. احذف أي بيانات خاصة قبل الاستيراد.','Choose a price job JSON result or a report matching the template. Status is as recorded, with no live polling. Remove private data first.')}</p>
      <div className="flex flex-wrap justify-between gap-2">
        {fileButton(t('تقرير المصادر لحد 32 كيلوبايت','Source report up to 32 KB'),'report')}
        <button type="button" className={control} onClick={()=>exportJson(Object.fromEntries(Object.keys(sources).map(key=>[key,{ok:null,lastSuccessMs:null,lastFailureMs:null,expiresMs:null,fallback:null}])),'rafeeq-sources-template.json')}>{t('نزّل القالب','Get template')}</button>
      </div>
      {report&&<p className={text}>{t('وقت مقارنة الصلاحية','Expiry checked at')} <bdi>{date(asOf)}</bdi></p>}
      <div className="grid min-w-0 gap-x-5 sm:grid-cols-2">
        {Object.entries(sources).map(([name,labels])=>{
          const item=report?.[name]
          const expired=item?.expires && item.expires<=asOf
          const Icon=!item?Minus:expired||!item.ok?AlertTriangle:CheckCircle2
          return <div key={name} className="min-w-0 border-t border-line py-3 dark:border-night-line">
            <div className="flex flex-wrap items-center gap-2"><Icon size={16} aria-hidden="true"/>
              <strong>{t(...labels)}</strong>
              <span className={!item?text:!item.ok||expired?warn:'text-sm text-emerald-800 dark:text-mint'}>{!item?t('من غير تقرير','No report'):expired?t('الصلاحية انتهت','Expired'):item.ok?t('نجح وقت الفحص','Passed at check'):t('محتاج مراجعة','Needs review')}</span>
            </div>
            {item&&<dl className={text}>{[[t('آخر نجاح','Last success'),date(item.success)],[t('آخر فشل','Last failure'),date(item.failure)],[t('نهاية الصلاحية','Expires'),date(item.expires)],[t('نسخة بديلة','Fallback'),item.fallback==null?'—':item.fallback?t('متاحة','Available'):t('مش متاحة','Unavailable')]].map(([key,value])=>
              <div key={key} className="flex flex-wrap justify-between gap-x-2"><dt>{key}</dt><dd><bdi>{value}</bdi></dd></div>)}</dl>}
          </div>
        })}
      </div>
    </details>
    <details className="border-t border-line dark:border-night-line">
      <summary className={control}>{t('روابط الخدمات المدمجة','Bundled service links')} · {t('مراجعة قديمة','Stale')} {stale} · {t('محتاج تحقق','Unverified')} {unverified}</summary>
      <p className={text}>{t('مصدر أساسي ناقص','Missing primary source')} {inventory.missing} · {t('صيغة رابط مرفوضة','Invalid link format')} {inventory.invalid}</p>
      <p className={text}>{t('نزّل بصمة الروابط وقارنها بإصدار تاني. الفحص للاسم والمسار فقط، ومش بيأكد إن الصفحة شغّالة أو محتواها ثابت.','Save this inventory and compare it across releases. Host and path comparison cannot verify availability or page contents.')}</p>
      <button type="button" className={control} onClick={()=>exportJson(inventory.entries,'rafeeq-service-links.json')}>{t('نزّل قائمة الروابط','Save inventory')}</button>
      {fileButton(t('قارن بقائمة سابقة لحد 256 كيلوبايت','Compare a previous inventory up to 256 KB'),'links')}
      {changes&&<div role="status" className={text}>
        <p>{t('اتغير','Changed')} {changes.changed.length} · {t('اتضاف','Added')} {changes.added.length} · {t('مش موجود دلوقتي','No longer present')} {changes.removed}</p>
        {changes.changed.map(id=><p key={id}><bdi>{id}</bdi> · {services.find(row=>row.id===id)?.name}</p>)}
      </div>}
    </details>
  </section>
}
