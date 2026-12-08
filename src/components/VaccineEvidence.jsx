import React from 'react'
import {usePublishedVaccineEvidence} from '../utils/publishedAreas'
export default function VaccineEvidence({itemId,hasOverride=false}){
 const {vaccineEvidence:rows,vaccineKeys,vaccineCheckedAt}=usePublishedVaccineEvidence()
 const evidence=rows[vaccineKeys[itemId]]
 if(!evidence)return null
 return <details data-testid={`vaccine-evidence-${itemId}`} className="rounded-xl border border-slate-200 p-2.5 text-xs leading-6 dark:border-night-line">
  <summary className="cursor-pointer font-bold text-nile dark:text-sky-200">المصدر الطبي والحدود · {evidence.title}</summary>
  <div className="mt-2 space-y-2 break-words">
   {hasOverride&&<p className="text-amber-700 dark:text-amber-300">المراجعة دي تخص البند الأصلي «{evidence.title}»، مش اعتماد طبي للاسم أو المكان المعدّل من لوحة الإدارة.</p>}
   <p>{evidence.summary}</p><p className="text-amber-700 dark:text-amber-300">{evidence.limit}</p>
   <ul className="space-y-1">{evidence.sources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">{source.title}</a></li>)}</ul>
   {evidence.contentSource&&<p className="text-slate-500"><a href={evidence.contentSource.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">مصدر التعديل المنشور</a> · <bdi dir="ltr">{evidence.contentSource.date}</bdi></p>}
   <p className="text-slate-500">تاريخ قراءة المصادر الأصلية: <bdi dir="ltr">{vaccineCheckedAt}</bdi>. تقارير تقييم منتجات، مش جدول قومي للتطعيمات الاختيارية ولا تأكيد سعر أو مخزون.</p>
  </div>
 </details>
}
