import {useEffect,useState} from 'react'
import {VISA_GUIDES} from '../data/visaGuides'
import {CONTENT_KINDS,upsertContentItem} from '../utils/appContent'
import {Button,Card,Field,inputCls,textareaCls} from './ui'
import {adminDir,adminText} from './adminI18n.js'
import DateInput from '../components/ui/DateInput.jsx'
export const TRAVEL_FIELD_NAMES={intro:'مقدمة الدولة',visaCentersNote:'ملاحظة فروع التأشيرة',name:'اسم المركز',city:'مدينة المركز',address:'العنوان',addressNote:'تنبيه العنوان',phone:'الهاتف',email:'البريد الإلكتروني',days:'أيام استقبال الطلبات',appointmentHours:'فترات المواعيد (سطر لكل فترة HH:MM-HH:MM)',note:'ملاحظة التواصل'}
const modeTitles={travelOverview:'مقدمة الدولة وملاحظة الفروع',travelCenter:'بيانات مركز موجود',visaContact:'تواصل البعثة المرتبط بالتأشيرة'}
import { directoryWord } from './travelRecordLabels.js'
function targetsFor(kind,lang='ar'){return VISA_GUIDES.flatMap(g=>kind==='travelOverview'?[{id:g.id,label:g.country,base:g,keys:{countryId:g.id}}]:kind==='travelCenter'?[...(g.medicalCenters||[]).map(r=>({...r,directory:'medical'})),...(g.visaCenters||[]).map(r=>({...r,directory:'visa'}))].map(r=>({id:r.id,label:`${g.country} / ${directoryWord(r.directory,lang)} / ${r.name} / ${r.city||r.address}`,base:r,keys:{countryId:g.id,centerId:r.id}})):g.types.filter(t=>t.contact).map(t=>({id:`${g.id}/${t.id}`,label:`${g.country} / ${t.name}`,base:t.contact,keys:{countryId:g.id,typeId:t.id}})))}
export default function TravelReferenceEditor({kind,items,ready,busy,propose,setMessage,abandon,markDirty,lang='ar'}){
 const at=(ar,vars)=>adminText(lang,ar,vars)

 const[pick,setPick]=useState(''),[form,setForm]=useState({}),[selected,setSelected]=useState({}),[sourceUrl,setSourceUrl]=useState(''),[sourceDate,setSourceDate]=useState('')
 const targets=targetsFor(kind,lang),target=targets.find(t=>t.id===pick),fields=Object.keys(CONTENT_KINDS[kind].fields).filter(k=>k!=='visaCentersNote'||target?.base.visaCentersNote)
 const old=target&&items.find(r=>r.kind===kind&&Object.entries(target.keys).every(([k,v])=>r[k]===v))
 // Key changes intentionally remount this editor. Selection uses stable IDs, never row labels.
 useEffect(()=>{const targets=targetsFor(kind,lang),t=targets.find(r=>r.id===pick),hit=t&&items.find(r=>r.kind===kind&&Object.entries(t.keys).every(([k,v])=>r[k]===v));setForm(Object.fromEntries(Object.keys(CONTENT_KINDS[kind].fields).map(k=>{const v=hit?.patch[k]??t?.base[k]??'';return[k,Array.isArray(v)?v.join('\n'):v]})));setSelected(Object.fromEntries(Object.keys(hit?.patch||{}).map(k=>[k,true])));setSourceUrl(hit?.sourceUrl||'');setSourceDate(hit?.sourceDate||'')},[kind,pick,items,lang])
 const change=(setter,value)=>{markDirty();setter(value)}
 const review=()=>{
  if(!target)return
  const patch=Object.fromEntries(fields.filter(k=>selected[k]).map(k=>[k,k==='appointmentHours'?String(form[k]||'').split('\n').map(v=>v.trim()).filter(Boolean):String(form[k]||'').trim()]))
  const next=upsertContentItem(items,{kind,...target.keys,patch,sourceUrl:sourceUrl.trim(),sourceDate})
  if(!next){setMessage(at('راجع الحقول المختارة والمصدر HTTPSوتاريخ القراءة غير المستقبلي. النصوص لحد 600 حرف. الهاتف والبريد وفترات الموعد لازم بصيغة صحيحة. مفيش حذف ضمني لحقل فاضي.'));return}
  propose({schemaVersion:1,items:next.items},at('{label}: {mode}',{label:target.label,mode:at(modeTitles[kind])}))
 }
 return <Card dir={adminDir(lang)} title={at(modeTitles[kind])} subtitle={at('تعديل نصوص لنفس الهوية الموجودة فقط، مش إضافة جهة أو اعتماد مركز أو حجز. اختار الحقول اللي المصدر يغطيها. المصدر الجديد ما يثبتش باقي بيانات السجل. إزالة المنشور من مراجعة إزالة التعديل بالقائمة.')}>
 <Field label={at('سجل السفر المرجعي')}><select aria-label={at('سجل السفر المرجعي')} className={inputCls} disabled={busy} value={pick} onChange={e=>{if(abandon())setPick(e.target.value)}}><option value="">{at('اختار السجل...')}</option>{targets.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></Field>
 {target&&<div className="mt-3 grid gap-3"><p data-testid="travel-reference-identity" className="break-words rounded-xl bg-paper p-3 text-xs font-bold leading-6 dark:bg-night">{target.label}<bdi className="block" dir="ltr">{target.id}</bdi></p>
 {fields.map(k=><div key={k} className="grid gap-2 rounded-xl border p-3 accent-brand"><label className="flex min-h-11 items-center gap-2 text-xs font-bold"><input aria-label={at('تعديل {field}',{field:at(TRAVEL_FIELD_NAMES[k])})} type="checkbox" disabled={busy||Object.hasOwn(old?.patch||{},k)} checked={!!selected[k]} onChange={e=>change(setSelected,{...selected,[k]:e.target.checked})}/>{at('تعديل {field}',{field:at(TRAVEL_FIELD_NAMES[k])})}</label>{selected[k]&&<Field label={at(TRAVEL_FIELD_NAMES[k])}><textarea dir={['phone','email','appointmentHours'].includes(k)?'ltr':undefined} className={textareaCls} rows={k==='intro'?4:2} disabled={busy} value={form[k]||''} onChange={e=>change(setForm,{...form,[k]:e.target.value})}/></Field>}</div>)}
 <Field label={at('مصدر سجل السفر (HTTPS)')}><input dir="ltr" className={inputCls} disabled={busy} value={sourceUrl} onChange={e=>change(setSourceUrl,e.target.value)}/></Field><Field label={at('تاريخ قراءة سجل السفر')}><DateInput lang={lang}  className={inputCls} disabled={busy} value={sourceDate} onChange={e=>change(setSourceDate,e.target.value)}/></Field>
 <Button variant="primary" disabled={busy||!ready||!Object.values(selected).some(Boolean)} onClick={review}>{at('مراجعة سجل السفر قبل النشر')}</Button></div>}
 </Card>
}
