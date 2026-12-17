import {useEffect,useState} from 'react'
import {UI_TEXT,uiTextMax,uiTextKeys,uiTextIssue} from '../utils/uiText'
import {upsertContentItem} from '../utils/appContent'
import {Button,Card,Field,inputCls} from './ui'
import {adminDir,adminText} from './adminI18n.js'

// One screen at a time. The picker lists every string the dashboard may rewrite; the editor shows the shipped text,
// the length it must fit in, and what is published now. Nothing here can add a key: a value for a key that does not
// exist is refused on write and ignored on read.
export default function UiTextEditor({items,ready,busy,propose,setMessage,abandon,markDirty,lang='ar'}){
 const at=(ar,vars)=>adminText(lang,ar,vars)

 const[pick,setPick]=useState(uiTextKeys[0]),[text,setText]=useState('')
 const shipped=UI_TEXT[pick]||'',cap=uiTextMax(pick)
 const stored=(items||[]).find(row=>row.kind==='uiText'&&row.itemId===pick)
 useEffect(()=>{setText(stored?.patch?.text||UI_TEXT[pick]||'')},[pick,items]) // eslint-disable-line react-hooks/exhaustive-deps
 const set=value=>{markDirty();setText(value)}
 const review=()=>{
  const issue=uiTextIssue(pick,text)
  if(issue){setMessage(at(issue==='too-long'?'النص أطول من المساحة المتاحة للشاشة.':'النص مش صالح: لازم يكون موجود، ومش أطول من النص الأصلي، ومن غير أقواس.'));return}
  if(text===shipped&&!stored){setMessage(at('مفيش تغيير عن النص الأصلي.'));return}
  const next=upsertContentItem(items,{kind:'uiText',itemId:pick,patch:{text:text.trim()}})
  if(!next){setMessage(at('النص مش صالح: لازم يكون موجود، ومش أطول من النص الأصلي، ومن غير أقواس.'));return}
  propose({schemaVersion:1,items:next.items},at('تعديل نص الشاشة: {key}',{key:pick}))
 }
 const clear=()=>{
  if(!stored){setMessage(at('مفيش تعديل منشور للنص ده.'));return}
  propose({schemaVersion:1,items:(items||[]).filter(row=>!(row.kind==='uiText'&&row.itemId===pick))},at('مسح تعديل النص: {key}',{key:pick}))
 }
 return <Card dir={adminDir(lang)} title={at('نصوص الشاشات')} subtitle={at('النص اللي بيظهر في التطبيق. لو التعديل فاضي، النص الأصلي هو اللي بيظهر. أقصى طول للنص هو طول النص الأصلي، عشان الشكل ما يتكسرش.')}>
 <select aria-label={at('النص المستهدف')} className={inputCls} value={pick} disabled={busy} onChange={e=>{if(abandon()){setMessage('');setPick(e.target.value)}}}>{uiTextKeys.map(key=><option key={key} value={key}>{UI_TEXT[key]}</option>)}</select>
 <div className="mt-3 space-y-3">
  <p className="break-words text-xs"><b>{pick}</b> · <bdi>{at(stored?'تعديل منشور':'النص الأصلي')}</bdi></p>
  <Field label={at('النص المعروض')}><textarea aria-label={at('النص المعروض')} rows={3} maxLength={cap} className={inputCls} value={text} onChange={e=>set(e.target.value)}/></Field>
  <p className="text-xs" dir="ltr">{text.length}/{cap}</p>
  <div className="flex flex-wrap gap-2"><Button variant="primary" disabled={busy||!ready} onClick={review}>{at('مراجعة النص قبل النشر')}</Button><Button disabled={busy||!ready||!stored} onClick={clear}>{at('مسح التعديل')}</Button></div>
 </div>
 </Card>
}
