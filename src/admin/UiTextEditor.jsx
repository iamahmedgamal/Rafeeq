import {useEffect,useState} from 'react'
import {UI_TEXT,uiTextMax,uiTextKeys,uiTextIssue} from '../utils/uiText'
import {upsertContentItem} from '../utils/appContent'
import {Button,Card,Field,inputCls} from './ui'

// One screen at a time. The picker lists every string the dashboard may rewrite; the editor shows the shipped text,
// the length it must fit in, and what is published now. Nothing here can add a key: a value for a key that does not
// exist is refused on write and ignored on read.
export default function UiTextEditor({items,ready,busy,propose,setMessage,abandon,markDirty}){
 const[pick,setPick]=useState(uiTextKeys[0]),[text,setText]=useState('')
 const shipped=UI_TEXT[pick]||'',cap=uiTextMax(pick)
 const stored=(items||[]).find(row=>row.kind==='uiText'&&row.itemId===pick)
 useEffect(()=>{setText(stored?.patch?.text||UI_TEXT[pick]||'')},[pick,items]) // eslint-disable-line react-hooks/exhaustive-deps
 const set=value=>{markDirty();setText(value)}
 const review=()=>{
  const issue=uiTextIssue(pick,text)
  if(issue){setMessage(issue==='too-long'?'النص أطول من المساحة المتاحة للشاشة.':'النص مش صالح: لازم يكون موجود، ومش أطول من النص الأصلي، ومن غير أقواس.');return}
  if(text===shipped&&!stored){setMessage('مفيش تغيير عن النص الأصلي.');return}
  const next=upsertContentItem(items,{kind:'uiText',itemId:pick,patch:{text:text.trim()}})
  if(!next){setMessage('النص مش صالح: لازم يكون موجود، ومش أطول من النص الأصلي، ومن غير أقواس.');return}
  propose({schemaVersion:1,items:next.items},'تعديل نص الشاشة: '+pick)
 }
 const clear=()=>{
  if(!stored){setMessage('مفيش تعديل منشور للنص ده.');return}
  propose({schemaVersion:1,items:(items||[]).filter(row=>!(row.kind==='uiText'&&row.itemId===pick))},'مسح تعديل النص: '+pick)
 }
 return <Card title="نصوص الشاشات" subtitle="النص اللي بيظهر في التطبيق. لو التعديل فاضي، النص الأصلي هو اللي بيظهر. أقصى طول للنص هو طول النص الأصلي، عشان الشكل ما يتكسرش.">
 <select aria-label="النص المستهدف" className={inputCls} value={pick} disabled={busy} onChange={e=>{if(abandon()){setMessage('');setPick(e.target.value)}}}>{uiTextKeys.map(key=><option key={key} value={key}>{UI_TEXT[key]}</option>)}</select>
 <div className="mt-3 space-y-3">
  <p className="break-words text-xs"><b>{pick}</b> · <bdi>{stored?'تعديل منشور':'النص الأصلي'}</bdi></p>
  <Field label="النص المعروض"><textarea aria-label="النص المعروض" rows={3} maxLength={cap} className={inputCls} value={text} onChange={e=>set(e.target.value)}/></Field>
  <p className="text-xs" dir="ltr">{text.length}/{cap}</p>
  <div className="flex flex-wrap gap-2"><Button variant="primary" disabled={busy||!ready} onClick={review}>مراجعة النص قبل النشر</Button><Button disabled={busy||!ready||!stored} onClick={clear}>مسح التعديل</Button></div>
 </div>
 </Card>
}
