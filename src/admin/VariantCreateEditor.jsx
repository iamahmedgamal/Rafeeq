import { useState } from 'react'
import { VARIANTS } from '../data/variants'
import { BUILTIN } from '../data/services'
import { upsertContentItem } from '../utils/appContent'
import { Button, Card, Field, inputCls, textareaCls } from './ui'
import {adminDir,adminText} from './adminI18n.js'
const empty={serviceId:'',variantId:'',name:'',docs:'',steps:'',note:'',sourceUrl:'',sourceDate:''}
const fields=[['variantId','معرّف ثابت يبدأ بـ custom-'],['name','اسم الحالة'],['docs','الأوراق، سطر لكل ورقة'],['steps','الخطوات، سطر لكل خطوة'],['note','حدود المصدر وتنبيهات الحالة'],['sourceUrl','رابط المصدر HTTPS'],['sourceDate','تاريخ قراءة المصدر']]
export default function VariantCreateEditor({items,ready,busy,propose,setMessage,abandon,markDirty,lang='ar'}){
 const at=(ar,vars)=>adminText(lang,ar,vars)

 const [form,setForm]=useState(empty),[selected,setSelected]=useState('')
 const existing=items.filter(row=>row.kind==='variantCreate')
 const set=(key,value)=>{markDirty();setForm(old=>({...old,[key]:value}))}
 const choose=value=>{if(!abandon())return;setSelected(value);const row=existing.find(item=>`${item.serviceId}/${item.variantId}`===value);setForm(row?{...row,...row.patch,docs:row.patch.docs.join('\n'),steps:row.patch.steps.join('\n')}:empty)}
 const review=()=>{
  const {serviceId,variantId,sourceUrl,sourceDate}=form
  if(!BUILTIN.some(service=>service.id===serviceId)||(VARIANTS[serviceId]||[]).some(row=>row.id===variantId)){setMessage(at('اختار خدمة موجودة ومعرّف جديد لا يغيّر حالة أصلية.'));return}
  const duplicate=existing.some(row=>row.serviceId===serviceId&&row.variantId===variantId)
  if(duplicate&&selected!==`${serviceId}/${variantId}`){setMessage(at('المعرّف مستخدم بالفعل. اختار الحالة المحفوظة لتعديلها.'));return}
  const patch=Object.fromEntries(['name','docs','steps','note'].map(key=>[key,['docs','steps'].includes(key)?form[key].split('\n').map(x=>x.trim()).filter(Boolean):form[key].trim()]))
  const next=upsertContentItem(items,{kind:'variantCreate',serviceId,variantId,patch,sourceUrl:sourceUrl.trim(),sourceDate})
  if(!next){setMessage(at('راجع كل الحقول: اسم وأوراق وخطوات وتنبيه ومصدر وتاريخ غير مستقبلي. المعرّف custom- ثم حروف إنجليزية صغيرة أو أرقام أو شرطة.'));return}
  propose({schemaVersion:1,items:next.items},at('{action} حالة طلب: {name}',{action:at(selected?'تعديل':'إنشاء'),name:patch.name}))
 }
 return <Card dir={adminDir(lang)} title={at('إنشاء وإدارة حالة طلب جديدة')} subtitle={at('لكل خدمة في الدليل الأساسي، حتى لو مفيش حالات طلب سابقة. الخدمات السحابية المستقلة المضافة من شاشة الخدمات مش مدعومة هنا بعد. لا يغير حالة أصلية أو هوية خدمة أو بيانات عميل. الرسوم والتقديم والمدة للحالة الجديدة تبقى غير مؤكدة ولا ترث رسوم الخدمة. حذف الإضافة بعد مراجعتها يوقف عرضها، ولا يمحو قوائم العميل المحفوظة.')}>
  <Field label={at('حالة جديدة أو محفوظة')}><select aria-label={at('الحالة الإضافية')} className={inputCls} value={selected} disabled={busy} onChange={e=>choose(e.target.value)}><option value="">{at('إنشاء حالة جديدة')}</option>{existing.map(row=><option key={`${row.serviceId}/${row.variantId}`} value={`${row.serviceId}/${row.variantId}`}>{row.patch.name} · {row.serviceId}/{row.variantId}</option>)}</select></Field>
  <Field label={at('الخدمة الأساسية')}><select aria-label={at('خدمة الحالة الجديدة')} className={inputCls} disabled={busy||!!selected} value={form.serviceId} onChange={e=>set('serviceId',e.target.value)}><option value="">{at('اختار الخدمة')}</option>{BUILTIN.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
  {fields.map(([key,label])=><Field key={key} label={at(label)}>{['docs','steps','note'].includes(key)?<textarea aria-label={at(label)} className={textareaCls} rows={key==='note'?3:4} value={form[key]} onChange={e=>set(key,e.target.value)} disabled={busy}/>:<input aria-label={at(label)} className={inputCls} type={key==='sourceDate'?'date':'text'} dir={['variantId','sourceUrl'].includes(key)?'ltr':undefined} value={form[key]} disabled={busy||(key==='variantId'&&!!selected)} onChange={e=>set(key,e.target.value)}/>}</Field>)}
  <Button variant="primary" disabled={!ready||busy} onClick={review}>{at('مراجعة حالة الطلب قبل النشر')}</Button>
 </Card>
}
