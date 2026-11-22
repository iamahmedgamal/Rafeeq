import { useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { VISA_GUIDES } from '../data/visaGuides'
import { usePublishedConfig } from '../utils/publishedConfig'
import { normalizeAppContent, visaNoteFor } from '../utils/appContent'

const KIND = { official: 'رسمي', 'official-listing': 'قائمة على منصة رسمية', 'authorized-agent': 'وكيل معتمد' }

function Srcs({ ids, byId }) {
  if (!ids || !ids.length) return <span className="text-[11px] text-slate-500 dark:text-slate-400"> (غير متاح)</span>
  return <span className="text-[11px]"> {ids.map(id => byId[id] ? <a key={id} href={byId[id].url} target="_blank" rel="noreferrer" className="me-1 font-bold text-brand underline">[{Object.keys(byId).indexOf(id) + 1}]</a> : null)}</span>
}

function Block({ title, children }) {
  return <section className="space-y-1"><h5 className="text-xs font-bold text-slate-700 dark:text-slate-200">{title}</h5>{children}</section>
}

export default function VisaGuide() {
  const appContent = usePublishedConfig('appContent', normalizeAppContent)
  const [ci, setCi] = useState(0)
  const [ti, setTi] = useState(0)
  const g = VISA_GUIDES[ci]
  const t = g.types[ti] || g.types[0]
  const byId = Object.fromEntries(g.sources.map(s => [s.id, s]))
  return (
    <div className="space-y-3 rounded-3xl bg-white p-4 ps-16 shadow-sm dark:bg-night-2" data-testid="visa-guide">
      <h3 className="text-sm font-bold">التأشيرات حسب الدولة</h3>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {VISA_GUIDES.map((x, i) => <button key={x.id} type="button" onClick={() => { setCi(i); setTi(0) }} className={'shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold ' + (i === ci ? 'bg-navy text-white' : 'bg-slate-100 dark:bg-night')}>{x.country}</button>)}
      </div>
      <details className="text-xs leading-5 text-slate-600 dark:text-slate-400"><summary className="cursor-pointer font-bold">عن البيانات دي · اطلعنا يوم {g.readAt}</summary><p className="pt-1">{g.intro} تاريخ اطلاعنا على المصادر: {g.readAt} (مش تاريخ نشرها).</p></details>
      <div className="flex flex-wrap gap-2">
        {g.types.map((x, i) => <button key={x.id} type="button" onClick={() => setTi(i)} className={'shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold ' + (i === ti ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-night')}>{x.name}</button>)}
      </div>
      <div className="space-y-3 rounded-2xl bg-paper p-3 text-xs leading-6 dark:bg-night">
        <Block title="مين يقدر يقدّم"><p>{t.eligibility.text}<Srcs ids={t.eligibility.src} byId={byId} /></p></Block>
        <Block title="الأوراق"><ul className="list-disc ps-5">{t.documents.map((d, i) => <li key={i}>{d.text}<Srcs ids={d.src} byId={byId} /></li>)}</ul></Block>
        <Block title="الخطوات"><ol className="list-decimal ps-5">{t.steps.map((d, i) => <li key={i}>{d.text}<Srcs ids={d.src} byId={byId} /></li>)}</ol></Block>
        <Block title="تقدّم فين"><ul className="list-disc ps-5">{t.where.map((d, i) => <li key={i}>{d.text}<Srcs ids={d.src} byId={byId} /></li>)}</ul></Block>
        {t.contact && <Block title="بيانات البعثة في القاهرة">
          <p>{t.contact.address}</p>
          <p>التليفون: <a href={'tel:'+t.contact.phone} className="font-bold text-brand underline"><bdi dir="ltr">{t.contact.phone}</bdi></a></p>
          <p>البريد: <a href={'mailto:'+t.contact.email} className="break-all font-bold text-brand underline"><bdi dir="ltr">{t.contact.email}</bdi></a></p>
          <p>{t.contact.days} · {t.contact.appointmentHours.map((hours,i)=><span key={hours}>{i>0&&' · '}<bdi dir="ltr" className="whitespace-nowrap">{hours}</bdi></span>)}</p>
          <p>{t.contact.note}<Srcs ids={t.contact.src} byId={byId}/></p>
        </Block>}
        <Block title="التكلفة">{t.costs.map((c, i) => <p key={i}><b>{c.label}:</b> {c.unknown ? 'غير متاح' : c.amount}{c.kind ? ' (' + ({ base: 'رسم أساسي، مش الإجمالي', appointment: 'رسم موعد، مش تكلفة الفحص', extra: 'رسم إضافي', total: 'الإجمالي' }[c.kind] || c.kind) + ')' : ''}{c.note ? '.' : ''}{c.note ? String(c.note).split('\n').map((line, j) => <span key={j} className="mt-1 block">{line}</span>) : null}<Srcs ids={c.src} byId={byId} /></p>)}</Block>
        <Block title="الفحص الطبي"><p>{t.medical.text}<Srcs ids={t.medical.src} byId={byId} /></p></Block>
        {(() => { const n = visaNoteFor(appContent?.items, g.id, t.id); return n ? <p data-testid="visa-note" className="rounded-xl bg-white p-2 dark:bg-night-2">{n.patch.note} <a href={n.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-brand underline">المصدر</a> (اتقرا {n.sourceDate}).</p> : null })()}
        {!!t.caveats?.length && <Block title="لازم تعرف"><ul className="list-disc ps-5">{t.caveats.map((c, i) => <li key={i}>{c}</li>)}</ul></Block>}
      </div>
      {t.id === 'work' && !!g.medicalCenters && (
        <details className="rounded-2xl bg-paper p-3 text-xs dark:bg-night">
          <summary className="cursor-pointer font-bold">مراكز الفحص المعتمدة في مصر ({g.medicalCenters.length})</summary>
          <p className="py-1 text-slate-600 dark:text-slate-400">اختيار المركز والموعد بيتوقف على نوع حجز وافد؛ الخيار المميز بيعرض اختيار المركز والتاريخ. القائمة للمراجعة، ومش عرض مواعيد متاحة أو أسعار كشف. العناوين القديمة اللي ما اتصححتش هنا محتاجة تأكيد قبل الزيارة. أرقام التليفون الناقصة ما اتعملتش روابط.<Srcs ids={['wafid-list', 'wafid-booking']} byId={byId}/></p>
          <ul className="space-y-1">{g.medicalCenters.map((m, i) => <li key={i}><b>{m.name}</b> · {m.city} · <bdi>{m.address}</bdi>{m.addressNote&&<p className="text-amber-700 dark:text-amber-300">{m.addressNote}</p>}</li>)}</ul>
        </details>
      )}
      {(t.id === 'work' || t.id === 'family') && !!g.visaCenters?.length && (
        <details className="rounded-2xl bg-paper p-3 text-xs dark:bg-night">
          <summary className="cursor-pointer font-bold">فروع تساهيل المقروءة ({g.visaCenters.length})</summary>
          <p className="py-1 text-slate-600 dark:text-slate-400">{g.visaCentersNote}</p>
          <ul className="space-y-1">{g.visaCenters.map((m, i) => <li key={i}><b>{m.name}</b> · {m.address}</li>)}</ul>
        </details>
      )}
      <details className="text-xs">
        <summary className="cursor-pointer font-bold">المصادر ({g.sources.length})</summary>
        <ol className="list-decimal space-y-1 ps-5 pt-1">{g.sources.map(s => <li key={s.id}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-brand underline">{s.name}<ExternalLink size={11} /></a> · {KIND[s.kind] || s.kind}</li>)}</ol>
      </details>
    </div>
  )
}
