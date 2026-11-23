import React from 'react'
import {vaccineEvidenceFor,VACCINE_EVIDENCE_CHECKED_AT} from '../data/vaccineEvidence'
export default function VaccineEvidence({itemId,hasOverride=false}){
 const evidence=vaccineEvidenceFor(itemId)
 if(!evidence)return null
 return <details data-testid={`vaccine-evidence-${itemId}`} className="rounded-xl border border-slate-200 p-2.5 text-xs leading-6 dark:border-night-line">
  <summary className="cursor-pointer font-bold text-nile dark:text-sky-200">المصدر الطبي والحدود · {evidence.title}</summary>
  <div className="mt-2 space-y-2 break-words">
   {hasOverride&&<p className="text-amber-700 dark:text-amber-300">المراجعة دي تخص البند الأصلي «{evidence.title}»، مش اعتماد طبي للاسم أو المكان المعدّل من لوحة الإدارة.</p>}
   <p>{evidence.summary}</p>
   {evidence.details?.map(detail=><section key={detail.product} className="rounded-lg bg-slate-100 p-2.5 dark:bg-night"><h4 className="font-bold">{detail.product}</h4><p>{detail.text}</p></section>)}
   <p className="text-amber-700 dark:text-amber-300">{evidence.limit}</p>
   <ul className="space-y-1">{evidence.sources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">{source.title}</a><p className="text-[11px] text-slate-500">{source.jurisdiction}</p></li>)}</ul>
   <p className="text-slate-500">تاريخ قراءة المصادر: <bdi dir="ltr">{VACCINE_EVIDENCE_CHECKED_AT}</bdi>. تقارير تقييم ونشرات منتجات محددة، مش جدول قومي للتطعيمات الاختيارية ولا تأكيد سعر أو مخزون.</p>
  </div>
 </details>
}
