import { useState } from 'react'
import { Activity, Download, Gauge } from 'lucide-react'
import { TAB_SOURCES, adminSourcesForTab } from './readBudget.js'
import { PAGE_SIZE } from './pagedSources.js'
import { EVENTS_SAMPLE_LIGHT, EVENTS_SAMPLE_LARGE } from './refreshPolicy.js'
import { aggregateInsights, allowance, pagePlan, weeklyReport } from './operationsBrief.js'

const muted = 'text-xs leading-6 text-slate-600 dark:text-slate-300'
const warning = 'text-sm font-semibold text-amber-900 dark:text-amber-200'
const field = 'w-full min-w-0 min-h-11 rounded-xl border border-line bg-white px-3 text-sm text-nile dark:border-night-line dark:bg-night dark:text-white'
const sub = 'mt-3 border-t border-line pt-3 dark:border-night-line'
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-nile px-3 text-sm font-bold text-white dark:bg-mint dark:text-night'
const TAB_NAMES = {
  home:['نظرة عامة','Overview'], users:['المستخدمين','Users'], ai:['المساعد','Assistant'],
  referrals:['الدعوات','Referrals'], releases:['الإصدارات','Releases'],
  website:['الموقع','Website'], audio:['الصوت','Audio'], set:['الإعدادات','Settings']
}
const sectionNames = {
  services:['الخدمات','Services'], transit:['المواصلات','Transport'], worship:['العبادات','Worship'],
  community:['المجتمع','Community'], vault:['الخزنة','Vault'], schools:['المدارس','Schools'],
  bills:['الفواتير','Bills'], expenses:['المصروفات','Expenses'], abroad:['السفر','Travel'],
  emergency:['الطوارئ','Emergency'], goals:['الأهداف','Goals'], products:['المنتجات','Products'],
  cards:['البطاقات','Cards'], inbox:['الإشعارات','Inbox'], profile:['الحساب','Account'],
  suggest:['الدعم','Support'], ask:['اسأل رفيق','Ask Rafeeq']
}
const percent = n => n == null ? '—' : n + '%'
function Budget({ t, allowedTabs, quota, loadedEvents, loadedUsers }) {
  const [tab,setTab] = useState('home')
  const [values,setValues] = useState({})
  const selected = allowedTabs.includes(tab) ? tab : 'home'
  const forecast = pagePlan([...adminSourcesForTab(selected), ...(selected === 'home' ? ['users'] : [])],
    PAGE_SIZE, selected === 'home' ? EVENTS_SAMPLE_LIGHT : 0)
  return <section className={sub}>
    <h3 className="flex items-center gap-2 font-bold"><Gauge size={18} aria-hidden="true"/>{t('ميزانية القراءات','Read budget')}</h3>
    {quota && <p role="status" className={warning}>{t('فيه مصدر وصل لحد الاستخدام. استنى قبل ما تحدّث.','A source has hit its quota. Wait before refreshing.')}</p>}
    <p className={muted}>{t('المعروض حاليًا من الصفحات المحمّلة','Rows currently loaded')} · {t('المستخدمين','Users')} {loadedUsers ?? '—'} · {t('الأحداث','Events')} {loadedEvents ?? '—'}</p>
    <div className="mt-2 grid items-end gap-2 sm:grid-cols-2">
      <label className="grid min-w-0 gap-1 text-xs font-bold">{t('تقدير فتح صفحة من غير كاش','Cold page estimate')}
        <select className={field} value={selected} onChange={e=>setTab(e.target.value)}>
          {Object.keys(TAB_SOURCES).filter(k=>k==='home'||allowedTabs.includes(k)).map(k=>
            <option key={k} value={k}>{t(...TAB_NAMES[k])}</option>)}
        </select>
      </label>
      <div className="rounded-xl bg-paper px-3 py-2 dark:bg-night">
        <strong>{t('لحد','Up to')} {forecast.rows} {t('سجل','rows')}</strong>
        <div className={muted}>{forecast.aggregations} {t('طلبات عدّ من القارئ المشترك','shared count queries')}</div>
      </div>
    </div>
    <p className={muted}>{t('التقدير للصفحات والإعدادات المشتركة وعينة الرئيسية فقط. مش فاتورة Firebase. مش شامل الفهارس أو العدادات الإضافية أو الطلبات الخاصة بكل قسم أو التحديث الحي.','Covers shared pages, settings and the home sample only. Excludes index billing, additional counts, tab-specific queries and live updates.')}
      {selected==='home' && <> {t('توسيع عينة الأحداث طلب مستقل بحد','A larger event sample is a separate request capped at')} {EVENTS_SAMPLE_LARGE}.</>}</p>
    <details>
      <summary className="min-h-11 cursor-pointer py-3 font-bold">{t('قارن استخدام النهارده بالحدود','Check today’s usage against your limits')}</summary>
      <p className={muted}>{t('انقل الأرقام من لوحة Firebase لنفس اليوم والمشروع. الأرقام بتفضل هنا لحد ما تسيب الشاشة.','Enter values from Firebase for the same day and project. Values stay on this screen only.')}</p>
      {['read','write'].map(kind=>{
        const name = kind==='read'?t('القراءات','Reads'):t('الكتابات','Writes')
        const result = allowance(values[kind], values[kind+'Max'], kind==='read'?forecast.rows:0)
        return <fieldset key={kind} className="mt-3 min-w-0">
          <legend className="font-bold">{name}</legend>
          <div className="grid grid-cols-2 gap-2">
            {[kind,kind+'Max'].map(key=><label key={key} className="grid min-w-0 gap-1 text-xs">
              {key===kind?t('المستهلك','Used'):t('الحد اليومي','Daily limit')}
              <input value={values[key]||''} inputMode="numeric" dir="ltr" maxLength={12} className={field}
                onChange={e=>{const value=e.target.value; if(/^\d*$/.test(value))setValues(old=>({...old,[key]:value}))}}/>
            </label>)}
          </div>
          <p role="status" className={result&&result.status!=='ok'?warning:muted}>
            {result ? <>{t('المتبقي','Remaining')} {result.remaining} · {{
              ok:t('أقل من 80%','Under 80%'), near:t('استخدمت 80% أو أكتر','At least 80% used'),
              exhausted:t('وصلت للحد','Limit reached'), risk:t('التقدير ممكن يستهلك الباقي','The page estimate may use the remaining allowance')
            }[result.status]}</> : t('اكتب الاستهلاك وحد أكبر من صفر.','Enter usage and a positive limit.')}
          </p>
        </fieldset>
      })}
    </details>
  </section>
}

function download(text, filename) {
  const url = URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}

function Insights({t}) {
  const [model,setModel] = useState(null)
  const [invalid,setInvalid] = useState(false)
  const [mode,setMode] = useState('opens')
  const [busy,setBusy] = useState(false)
  async function load(e) {
    const file=e.target.files?.[0]
    e.target.value=''
    if (!file || busy) return
    setModel(null);setInvalid(false);setBusy(true)
    try {
      const parsed = file.size <= 65536 && aggregateInsights(JSON.parse(await file.text()))
      if (!parsed) setInvalid(true)
      else setModel(parsed)
    } catch { setInvalid(true) }
    finally { setBusy(false) }
  }
  const row = (label,value) => <div key={label} className="flex flex-wrap justify-between gap-x-3 border-b border-line py-2 text-xs last:border-0 dark:border-night-line"><span>{label}</span><strong className="break-words tabular-nums">{value}</strong></div>
  const funnel = (name,v) => row(name, <>{v.registered} · {v.activated} ({percent(v.activation)}) · {v.pro} ({percent(v.conversion)})</>)
  const example = {
    env:'prod',from:'YYYY-MM-DD',to:'YYYY-MM-DD',
    sections:[{id:'services',opens:null,quickExits:null,misses:null}],
    cohorts:Object.fromEntries([1,7,30].map(day=>[day,{eligible:null,returned:null}])),
    funnel:{registered:null,activated:null,pro:null},
    versions:[{version:'0.0.0',funnel:{registered:null,activated:null,pro:null}}]
  }
  return <details className={sub}>
    <summary className="min-h-11 cursor-pointer py-3 font-bold">{t('استخدام الأقسام والرجوع للتطبيق','Section usage and retention')}</summary>
    <p className={muted}>{t('عينة الأحداث الحالية ما تثبتش رجوع الأشخاص ولا رحلة الاشتراك. اختار ملف مجاميع موثوق، من غير حسابات أو نصوص بحث. بيتقري هنا فقط.','The event sample cannot prove retention or a subscription funnel. Choose a trusted aggregate file without accounts or raw searches. Processed locally only.')}</p>
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <label className="grid min-w-0 flex-1 gap-1 text-xs">{t('ملف مجاميع JSON لحد 64 كيلوبايت','Aggregate JSON up to 64 KB')}
        <input type="file" accept=".json,application/json" className="min-h-11 w-full min-w-0 max-w-full py-2" disabled={busy} onChange={load}/>
      </label>
      <button className={button} type="button" onClick={()=>download(JSON.stringify(example,null,2),'rafeeq-aggregate-template.json')}>{t('نزّل القالب','Get template')}</button>
    </div>
    {invalid && <p role="alert" className={warning}>{t('راجع القالب والفترة والأعداد. لازم الفترة تكون انتهت، ومن غير حقول إضافية.','Check the template, period and counts. Use completed days only and no extra fields.')}</p>}
    {model && <div className="mt-3 space-y-3">
      <p className="font-bold">{t('من الملف المحلي','Local file')} · <bdi>{model.from} – {model.to}</bdi></p>
      <label className="grid gap-1">{t('أعلى 10 أقسام حسب','Top 10 sections by')}
        <select value={mode} className={field} onChange={e=>setMode(e.target.value)}>
          <option value="opens">{t('عدد مرات الفتح','Opens')}</option>
          <option value="exitRate">{t('نسبة الخروج السريع','Quick exit rate')}</option>
          <option value="misses">{t('عمليات البحث من غير نتيجة','Searches with no results')}</option>
        </select>
      </label>
      <div>{[...model.sections].sort((a,b)=>(b[mode]??-1)-(a[mode]??-1)).slice(0,10).map(v=>
        row(t(...sectionNames[v.id]),mode==='exitRate'?percent(v.exitRate):v[mode]))}</div>
      <h4 className="font-bold">{t('رجعوا في اليوم المحدد من المؤهلين','Day-specific returns among eligible users')}</h4>
      <div>{model.retention.map(v=>row(t('يوم ','Day ')+v.day,<bdi>{v.returned} / {v.eligible} · {percent(v.percent)}</bdi>))}</div>
      <h4 className="font-bold">{t('سجّلوا · استخدموا ميزة · اشتركوا في Pro','Registered · used a feature · subscribed to Pro')}</h4>
      <div>{funnel(t('الكل','All'),model.overall)}{model.versions.map(v=>funnel(v.version,v))}</div>
      <p className={muted}>{t('كل نسبة من الخطوة اللي قبلها. اختلاف الإصدارات وحده ما يثبتش سبب التغيير. الشرطة معناها مفيش مقام صالح.','Each rate uses the previous stage. Version differences do not establish causality. A dash means no valid denominator.')}</p>
      <button type="button" className={button} onClick={()=>setModel(null)}>{t('شيل التقرير من الشاشة','Clear report')}</button>
    </div>}
  </details>
}

export default function ReviewDesk({ lang, allowedTabs, series, now, queues, quota, loadedEvents, loadedUsers, canReadAuthStats }) {
  const t = (ar,en)=>lang==='en'?en:ar
  const week = weeklyReport(series,now)
  const lines = week && [
    t('رفيق · آخر 7 أيام كاملة بتوقيت القاهرة','Rafeeq · last 7 completed Cairo days'),
    week.from+' – '+week.to,
    t('أحداث الإنتاج','Production events')+' · '+week.events,
    t('أول فتح','First opens')+' · '+week.firstOpens,
    ...(week.peak?[t('أعلى يوم في النشاط','Peak event day')+' · '+week.peak]:[]),
    '', t('قوائم المراجعة وقت التصدير حسب صلاحياتك','Queues at export time within your access'),
    ...queues.map(q=>q.label+' · '+(Number.isSafeInteger(q.count)?q.count:t('غير متاح','Unavailable')))
  ]
  return <details className="mt-4 min-w-0 rounded-xl border border-line bg-white px-4 text-sm text-nile dark:border-night-line dark:bg-night-2 dark:text-white">
    <summary className="min-h-11 cursor-pointer py-3 font-bold">{t('ملخص الأسبوع واستهلاك الداشبورد','Weekly report and dashboard usage')}</summary>
    <div className="pb-3">
      <h3 className="flex items-center gap-2 font-bold"><Activity size={18} aria-hidden="true"/>{t('آخر 7 أيام كاملة بتوقيت القاهرة','Last 7 completed Cairo days')}</h3>
      {week ? <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div><bdi>{week.from} – {week.to}</bdi>
          <p className={muted}>{lines.slice(2,week.peak?5:4).join(' / ')}</p>
        </div>
        <button type="button" className={button} onClick={()=>download(lines.join('\n'),'rafeeq-'+week.to+'.txt')}>
          <Download size={16} aria-hidden="true"/>{t('نزّل الملخص وقوائم المراجعة','Export summary and queues')}
        </button>
      </div> : <p className={muted}>{t('لسه مفيش أسبوع كامل من بيانات الإنتاج المحدثة. الأيام الناقصة مش هتتحسب أصفار.','No full week of current production counts. Missing days are not zero.')}</p>}
      <Budget {...{t,allowedTabs,quota,loadedEvents,loadedUsers}}/>
      {canReadAuthStats && <Insights t={t}/>}
    </div>
  </details>
}
