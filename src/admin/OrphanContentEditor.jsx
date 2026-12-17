import {useEffect,useState} from 'react'
import {upsertContentItem,removeContentItem} from '../utils/appContent'
import {ORPHAN_SECTIONS,ORPHAN_SOURCE_HINTS,orphanForm,orphanItem,orphanRow,orphanSection,orphanStored} from './orphanContentSections'
import {Button,Card,Field,inputCls,textareaCls} from './ui'
import DateInput from '../components/ui/DateInput.jsx'
import {adminDir,adminText} from './adminI18n.js'

// Seven content kinds are validated by the publisher and rendered by screens, and no dashboard screen wrote them:
// the independence banner, the official sources list, our own social links, the Nile bus route texts and the bus
// notice, the vaccine evidence notes, and the holiday rows. The reader, the validator and the merge were already
// there; the door was missing. Every write below goes through upsertContentItem and the same publish review as the
// rest of the dashboard, so the audit entry and the version bump are the ones the other editors already produce.
const isChoice=spec=>String(spec).startsWith('choice:')
const choiceOptions=spec=>String(spec).replace('choice:','').split(',')
export default function OrphanContentEditor({items,ready,busy,propose,setMessage,abandon,markDirty,lang='ar'}){
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [kind,setKind]=useState(ORPHAN_SECTIONS[0].kind),[rowId,setRowId]=useState(ORPHAN_SECTIONS[0].rows[0].id),[form,setForm]=useState({})
  const section=orphanSection(kind)||ORPHAN_SECTIONS[0]
  const row=orphanRow(section,rowId)
  const stored=orphanStored(items,section.kind,row.id)
  useEffect(()=>{setForm(orphanForm(section,row.id,items))},[kind,row.id,items])
  const set=(key,value)=>{markDirty();setForm(old=>({...old,[key]:value}))}
  const pickSection=next=>{if(!abandon())return;setMessage('');const chosen=orphanSection(next)||ORPHAN_SECTIONS[0];setKind(chosen.kind);setRowId(chosen.rows[0].id)}
  const pickRow=next=>{if(!abandon())return;setMessage('');setRowId(next)}
  const review=()=>{
    // The reader ignores a link that is not https, so the editor says so before publishing instead of writing an
    // override that would silently leave the shipped link in place.
    if('url' in form&&String(form.url||'').trim()&&!/^https:\/\//i.test(String(form.url).trim())){setMessage(at('الرابط لازم يبدأ بـ https.'));return}
    const item=orphanItem(section,row.id,form)
    const next=upsertContentItem(items,item)
    if(!next){
      setMessage(section.sourced
        ?at('مرفوض: لازم مصدر HTTPS وتاريخ قراءة صحيح مش في المستقبل. قسم التطعيمات بيطلب موقع هيئة الدواء المصرية، والإجازات بتطلب موقع حكومي .gov.eg.')
        :at('مرفوض: راجع الحقول. الرابط لازم HTTPS، والنص مش فيه وسوم.'))
      return
    }
    propose({schemaVersion:1,items:next.items},at(section.title)+' · '+at(row.label))
  }
  const clear=()=>{
    if(!stored){setMessage(at('مفيش تعديل منشور للصف ده.'));return}
    propose({schemaVersion:1,items:removeContentItem(items,{kind:section.kind,itemId:row.itemId||row.id})},at('مسح تعديل {title} · {label}',{title:at(section.title),label:at(row.label)}))
  }
  return <div dir={adminDir(lang)}><Card title={at('محتوى منشور بلا محرر')} subtitle={at('سبع أنواع التطبيق بيقراها من غير شاشة بتكتبها. اللي بتعدله هنا بيمشي على نفس المراجعة والنشر وسجل التدقيق زي باقي المحررين.')}>
    <div className="grid gap-2 sm:grid-cols-2">
      <label className="grid gap-1 text-xs font-bold">{at('القسم')}<select aria-label={at('قسم المحتوى')} className={inputCls} value={kind} disabled={busy} onChange={event=>pickSection(event.target.value)}>{ORPHAN_SECTIONS.map(item=><option key={item.kind} value={item.kind}>{at(item.title)}</option>)}</select></label>
      <label className="grid gap-1 text-xs font-bold">{at('الصف')}<select aria-label={at('الصف المستهدف')} className={inputCls} value={row.id} disabled={busy||section.rows.length<2} onChange={event=>pickRow(event.target.value)}>{section.rows.map(item=><option key={item.id} value={item.id}>{at(item.label)}</option>)}</select></label>
    </div>
    <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">{at(section.note)}</p>
    <p className="mt-1 break-words rounded-xl bg-paper p-3 text-xs font-bold leading-6 dark:bg-night"><bdi>{section.kind}</bdi> · <bdi>{row.itemId||row.id}</bdi> · {stored?at('تعديل منشور'):at('النص الأصلي')}</p>
    <div className="mt-3 grid gap-3">
      {section.fields.map(([key,label,spec])=>isChoice(spec)
        ? <Field key={key} label={at(label)}><select className={inputCls} value={form[key]??''} disabled={busy} onChange={event=>set(key,event.target.value)}>{choiceOptions(spec).map(option=><option key={option} value={option}>{option}</option>)}</select></Field>
        : spec==='area'
          ? <Field key={key} label={at(label)}><textarea className={textareaCls} rows={3} maxLength={600} value={form[key]??''} disabled={busy} onChange={event=>set(key,event.target.value)}/></Field>
          : <Field key={key} label={at(label)}><input dir={key==='url'?'ltr':undefined} className={inputCls} maxLength={600} value={form[key]??''} disabled={busy} onChange={event=>set(key,event.target.value)}/></Field>)}
      {section.sourced&&<>
        <Field label={at('رابط المصدر (HTTPS)')}><input dir="ltr" className={inputCls} value={form.sourceUrl??''} disabled={busy} onChange={event=>set('sourceUrl',event.target.value)}/></Field>
        <Field label={at('تاريخ قراءة المصدر')}><DateInput lang={lang} className={inputCls} value={form.sourceDate??''} onChange={event=>set('sourceDate',event.target.value)}/></Field>
        <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{at(ORPHAN_SOURCE_HINTS[section.kind]||'')}</p>
      </>}
    </div>
    <div className="mt-3 flex flex-wrap gap-2">
      <Button variant="primary" disabled={busy||!ready} onClick={review}>{at('مراجعة التعديل قبل النشر')}</Button>
      <Button disabled={busy||!ready||!stored} onClick={clear}>{at('مسح التعديل المنشور')}</Button>
    </div>
  </Card></div>
}
