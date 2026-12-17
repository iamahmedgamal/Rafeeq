import {useEffect,useState} from 'react'
import {BUILTIN} from '../data/services'
import {upsertContentItem} from '../utils/appContent'
import {Button,Card,Field,inputCls,textareaCls} from './ui'
import {adminDir,adminText} from './adminI18n.js'
const empty={itemId:'',serviceId:'',name:'',address:'',hours:'',phone:'',url:'',lat:'',lng:'',sourceUrl:'',sourceDate:''}
const fields=[['itemId','هوية المكتب custom-office-'],['name','اسم المكتب الجديد'],['address','عنوان المكتب الجديد'],['hours','مواعيد المكتب حسب المصدر'],['phone','هاتف المكتب الجديد'],['url','موقع المكتب HTTPS'],['lat','خط العرض التقريبي'],['lng','خط الطول التقريبي'],['sourceUrl','مصدر المكتب HTTPS'],['sourceDate','تاريخ مصدر المكتب']]
export default function PlaceCreateEditor({items,ready,busy,propose,setMessage,abandon,markDirty,lang='ar'}){
 const at=(ar,vars)=>adminText(lang,ar,vars)

 const [form,setForm]=useState(empty),[selected,setSelected]=useState('')
 useEffect(()=>{setSelected('');setForm(empty)},[items])
 const rows=items.filter(x=>x.kind==='placeCreate')
 const set=(key,value)=>{markDirty();setForm(f=>({...f,[key]:value}))}
 const pick=id=>{if(!abandon())return;setSelected(id);const row=rows.find(x=>x.itemId===id);setForm(row?{...empty,itemId:id,...row.patch,lat:row.patch.lat==null?'':String(row.patch.lat),lng:row.patch.lng==null?'':String(row.patch.lng),sourceUrl:row.sourceUrl,sourceDate:row.sourceDate}:empty)}
 const review=()=>{
  const itemId=form.itemId.trim()
  if(rows.some(x=>x.itemId===itemId)&&selected!==itemId){setMessage(at('الهوية موجودة، اختار المكتب المحفوظ لتعديله.'));return}
  const patch=Object.fromEntries(Object.keys(empty).filter(k=>!['itemId','sourceUrl','sourceDate'].includes(k)&&String(form[k]).trim()).map(k=>[k,['lat','lng'].includes(k)?Number(form[k]):String(form[k]).trim()]))
  const next=upsertContentItem(items,{kind:'placeCreate',itemId,patch,sourceUrl:form.sourceUrl.trim(),sourceDate:form.sourceDate})
  if(!next){setMessage(at('راجع الهوية والخدمة والاسم والعنوان والمواعيد والمصدر والتاريخ، والإحداثيين مع بعض لو متاحين. لا تخمن بيانات المكتب.'));return}
  propose({schemaVersion:1,items:next.items},at('{action} مكتب: {name}',{action:at(selected?'تعديل':'إنشاء'),name:patch.name}))
 }
 return <Card dir={adminDir(lang)} title={at('إضافة مكتب لخدمة موجودة')} subtitle={at('هوية مستقلة custom-office- لا تستبدل مكتب الدليل. الاسم والعنوان والمواعيد بمصدر وتاريخ، والموقع تقريبي غير موثق. المراجعة لا تثبت التشغيل أو التحقق الرسمي. الخدمة المختارة فقط هي اللي بتعرض الإضافة، وحذف التعديل المنشور يزيلها بعد وصول التحديث.')}>
 <Field label={at('مكتب إضافي محفوظ')}><select aria-label={at('مكتب إضافي محفوظ')} className={inputCls} value={selected} disabled={busy} onChange={e=>pick(e.target.value)}><option value="">{at('إضافة مكتب جديد')}</option>{rows.map(x=><option key={x.itemId} value={x.itemId}>{x.patch.name} · {x.itemId}</option>)}</select></Field>
 <Field label={at('الخدمة المرتبطة بالمكتب')}><select aria-label={at('الخدمة المرتبطة بالمكتب')} className={inputCls} disabled={busy} value={form.serviceId} onChange={e=>set('serviceId',e.target.value)}><option value="">{at('اختار الخدمة...')}</option>{BUILTIN.map(x=><option key={x.id} value={x.id}>{x.name} · {x.id}</option>)}</select></Field>
 {fields.map(([key,label])=><Field key={key} label={at(label)}>{['address','hours'].includes(key)?<textarea aria-label={at(label)} className={textareaCls} value={form[key]} disabled={busy} onChange={e=>set(key,e.target.value)}/>:<input aria-label={at(label)} type={key==='sourceDate'?'date':'text'} className={inputCls} dir={['itemId','lat','lng','sourceUrl','url','phone'].includes(key)?'ltr':undefined} value={form[key]} disabled={busy||key==='itemId'&&!!selected} onChange={e=>set(key,e.target.value)}/>}</Field>)}
 <Button disabled={!ready||busy} variant="primary" onClick={review}>{at('مراجعة المكتب الجديد قبل النشر')}</Button>
 </Card>
}
