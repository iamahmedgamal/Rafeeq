import {useState} from 'react'
import {VISA_GUIDES} from '../data/visaGuides'
import {upsertContentItem} from '../utils/appContent'
import {Button,Card,Field,inputCls,textareaCls} from './ui'
import {adminDir,adminText} from './adminI18n.js'
const empty={countryId:'',typeId:'',country:'',countryEn:'',intro:'',name:'',eligibility:'',docs:'',steps:'',where:'',caveats:'',sourceUrl:'',sourceDate:''}
const fields=[['countryId','معرّف الدولة الجديدة custom-'],['country','اسم الدولة بالعربي'],['countryEn','اسم الدولة بالإنجليزي'],['intro','حدود دليل الدولة'],['typeId','معرّف نوع التأشيرة custom-'],['name','اسم نوع التأشيرة'],['eligibility','شروط التقديم حسب المصدر، ليست قرار أهلية'],['docs','أوراق التأشيرة الجديدة، سطر لكل ورقة'],['steps','خطوات التأشيرة الجديدة، سطر لكل خطوة'],['where','جهات تقديم التأشيرة الجديدة، سطر لكل جهة'],['caveats','تنبيهات التأشيرة الجديدة، سطر لكل تنبيه'],['sourceUrl','مصدر إنشاء التأشيرة HTTPS'],['sourceDate','تاريخ مصدر إنشاء التأشيرة']]
const lists=['docs','steps','where','caveats'],long=['intro','eligibility',...lists]
export default function VisaCreateEditor({items,ready,busy,propose,setMessage,abandon,markDirty,lang='ar'}){
 const at=(ar,vars)=>adminText(lang,ar,vars)

 const [form,setForm]=useState(empty),[selected,setSelected]=useState('')
 const rows=items.filter(x=>x.kind==='visaCreate'),base=VISA_GUIDES.find(g=>g.id===form.countryId),saved=rows.find(x=>x.countryId===form.countryId)
 const set=(key,value)=>{markDirty();setForm(f=>({...f,[key]:value}))}
 const pick=value=>{if(!abandon())return;setSelected(value);const row=rows.find(x=>`${x.countryId}/${x.typeId}`===value);setForm(row?{...row,...row.patch,...Object.fromEntries(lists.map(k=>[k,row.patch[k].join('\n')]))}:empty)}
 const country=id=>{if(!abandon())return;const g=VISA_GUIDES.find(x=>x.id===id),row=rows.find(x=>x.countryId===id);setForm({...empty,countryId:id,country:g?.country||row?.patch.country||'',countryEn:g?.countryEn||row?.patch.countryEn||'',intro:g?.intro||row?.patch.intro||''});markDirty()}
 const review=()=>{
  if(base?.types.some(t=>t.id===form.typeId)){setMessage(at('نوع أصلي موجود لا يمكن استبداله من إنشاء نوع جديد.'));return}
  if(rows.some(x=>x.countryId===form.countryId&&x.typeId===form.typeId)&&selected!==`${form.countryId}/${form.typeId}`){setMessage(at('النوع موجود. اختاره من الحالات المحفوظة لتعديله.'));return}
  const patch=Object.fromEntries(Object.keys(empty).filter(k=>!['countryId','typeId','sourceUrl','sourceDate'].includes(k)).map(k=>[k,lists.includes(k)?form[k].split('\n').map(x=>x.trim()).filter(Boolean):form[k].trim()]))
  const next=upsertContentItem(items,{kind:'visaCreate',countryId:form.countryId,typeId:form.typeId,patch,sourceUrl:form.sourceUrl.trim(),sourceDate:form.sourceDate})
  if(!next||(!base&&!/^custom-[a-z0-9][a-z0-9-]{0,39}$/.test(form.countryId))){setMessage(at('راجع كل الحقول والمصدر والتاريخ. المعرف الجديد custom- بحروف صغيرة وأرقام وشرطة. لا تنشر شروطًا أو أوراقًا بلا مصدر.'));return}
  propose({schemaVersion:1,items:next.items},at('{action} دليل تأشيرة: {country} / {name}',{action:at(selected?'تعديل':'إنشاء'),country:patch.country,name:patch.name}))
 }
 return <Card dir={adminDir(lang)} title={at('إنشاء دولة أو نوع تأشيرة')} subtitle={at('إضافة دليل بمصدر وتاريخ، أو تعديل الإضافة المحفوظة. لا يستبدل الدول والأنواع الأصلية. لا يضيف أسعارًا أو شروط فحص طبي أو اعتماد مركز أو وعد قبول. حذف الإضافة بعد المراجعة يوقف عرضها بعد وصول النسخة الجديدة؛ النسخة المحفوظة أوفلاين قد تبقى حتى التحديث.')}>
  <Field label={at('تأشيرة إضافية محفوظة')}><select aria-label={at('تأشيرة إضافية محفوظة')} className={inputCls} value={selected} disabled={busy} onChange={e=>pick(e.target.value)}><option value="">{at('إنشاء دليل جديد')}</option>{rows.map(x=><option key={`${x.countryId}/${x.typeId}`} value={`${x.countryId}/${x.typeId}`}>{x.patch.country} / {x.patch.name}</option>)}</select></Field>
  <Field label={at('دولة موجودة أو دولة جديدة')}><select aria-label={at('دولة موجودة أو دولة جديدة')} className={inputCls} disabled={busy||!!selected} value={base||saved?form.countryId:''} onChange={e=>country(e.target.value)}><option value="">{at('دولة جديدة')}</option>{VISA_GUIDES.map(g=><option key={g.id} value={g.id}>{g.country}</option>)}{rows.filter((x,i,a)=>!VISA_GUIDES.some(g=>g.id===x.countryId)&&a.findIndex(y=>y.countryId===x.countryId)===i).map(x=><option key={x.countryId} value={x.countryId}>{x.patch.country}</option>)}</select></Field>
  {fields.map(([key,label])=><Field key={key} label={at(label)}>{long.includes(key)?<textarea aria-label={at(label)} rows={3} className={textareaCls} value={form[key]} disabled={busy||(key==='intro'&&!!(base||saved))} onChange={e=>set(key,e.target.value)}/>:<input aria-label={at(label)} type={key==='sourceDate'?'date':'text'} className={inputCls} value={form[key]} dir={['countryId','typeId','countryEn','sourceUrl'].includes(key)?'ltr':undefined} disabled={busy||(!!selected&&['countryId','typeId'].includes(key))||(['country','countryEn','countryId'].includes(key)&&!!(base||saved))} onChange={e=>set(key,e.target.value)}/>}</Field>)}
  <Button disabled={!ready||busy} variant="primary" onClick={review}>{at('مراجعة دليل التأشيرة الجديد قبل النشر')}</Button>
 </Card>
}
