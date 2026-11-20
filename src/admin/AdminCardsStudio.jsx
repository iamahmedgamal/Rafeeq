import { useEffect, useState } from 'react'
import { collection, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query } from 'firebase/firestore'
import { db } from '../firebase'
import { CARD_KINDS, CARD_PALETTES, cardsStudio, STARTER_CARDS } from '../utils/cardsStudio'
import { CardPreview } from '../components/CardsGallery'
import { adminApi } from './api'
import { Button, Card, PageHeader, inputCls } from './ui'

const empty = {id:'',title:'',body:'',source:'',kind:'information',palette:'nile',published:false}

export default function AdminCardsStudio(){
  const [draft,setDraft]=useState(empty)
  const [templates,setTemplates]=useState([])
  const [version,setVersion]=useState(null)
  const [history,setHistory]=useState([])
  const [editing,setEditing]=useState('')
  const [preview,setPreview]=useState(null)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const refresh=async()=>{
    setVersion(null)
    try{
      const [head,versions]=await Promise.all([
        getDocFromServer(doc(db,'settings','cardTemplates')),
        getDocsFromServer(query(collection(db,'settings','cardTemplates','versions'),orderBy('publishedAt','desc'),limit(10)))
      ])
      const id=head.data()?.version||''
      const saved=versions.docs.map(row=>({id:row.id,...row.data()}))
      setTemplates(head.exists()?(cardsStudio(saved.find(row=>row.id===id)?.value||head.data())?.templates||[]):STARTER_CARDS)
      setHistory(saved);setVersion(id)
    }catch{setMessage('إعدادات البطاقات وسجلها ما اتحمّلوش.')}
  }
  useEffect(()=>{refresh()},[])
  const change=event=>{
    const {name,value,checked,type}=event.target
    setDraft(current=>({...current,[name]:type==='checkbox'?checked:value}))
    setPreview(null)
  }
  const save=async restore=>{
    if(busy||version===null)return
    setBusy(true)
    try{
      const keep=templates.filter(row=>row.id!==editing)
      const value=cardsStudio({schemaVersion:1,templates:[...keep,draft]})
      if(!restore&&!value){setMessage('راجع الحقول ومعرّف البطاقة وعدد البطاقات.');return}
      const result=await adminApi('/api/account',{action:'publish_settings',kind:'cardTemplates',baseVersion:version,...(restore?{version:restore}:{value})})
      if(result.ok){setDraft(empty);setEditing('');setPreview(null);await refresh()}
      setMessage(result.ok?'تم حفظ نسخة جديدة.':result.error)
    }finally{setBusy(false)}
  }
  const inspect=()=>{
    const value=cardsStudio({schemaVersion:1,templates:[draft]})
    setPreview(value?.templates[0]||null)
    setMessage(value?'':'راجع معرّف البطاقة والعنوان والنص ورابط المصدر.')
  }
  return <div className="space-y-4">
    <PageHeader title="استوديو بطاقات رفيق" subtitle="البطاقات المنشورة علنية. استخدم نصوص عامة من مصدر موثوق ومن غير بيانات شخصية." actions={<Button onClick={refresh} disabled={busy}>تحديث</Button>}/>
    <Card title="البطاقات">
      <div className="flex flex-wrap gap-2"><Button onClick={()=>{setDraft(empty);setEditing('');setPreview(null)}}>بطاقة جديدة</Button>{templates.map(row=><Button key={row.id} onClick={()=>{setDraft(row);setEditing(row.id);setPreview(null)}}>{row.title} · {row.published?'منشورة':'مسودة'}</Button>)}</div>
    </Card>
    <Card title={editing?'تعديل البطاقة':'بطاقة جديدة'}>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">معرّف الرابط<input name="id" className={inputCls} maxLength={40} dir="ltr" value={draft.id} disabled={Boolean(editing)} onChange={change}/></label>
        <label className="grid gap-1 text-sm">عنوان البطاقة<input name="title" className={inputCls} maxLength={64} value={draft.title} onChange={change}/></label>
        <label className="grid gap-1 text-sm">المصدر<input name="source" className={inputCls} maxLength={500} dir="ltr" type="url" value={draft.source} onChange={change}/></label>
        <label className="grid gap-1 text-sm">النوع<select name="kind" className={inputCls} value={draft.kind||''} onChange={change}><option value="">حسب المحتوى</option>{Object.entries(CARD_KINDS).map(([key,[label]])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label className="grid gap-1 text-sm">نص المصدر اللي يظهر على الصورة<input name="attribution" className={inputCls} maxLength={100} value={draft.attribution||''} onChange={change}/></label>
        <label className="grid gap-1 text-sm">الخلفية والألوان<select name="palette" className={inputCls} value={draft.palette} onChange={change}>{Object.entries(CARD_PALETTES).map(([key,value])=><option key={key} value={key}>{value.label}</option>)}</select></label>
      </div>
      <label className="mt-3 grid gap-1 text-sm">النص العام<textarea name="body" className={inputCls} maxLength={700} rows={5} value={draft.body} onChange={change}/></label>
      <label className="my-3 flex items-start gap-2 text-sm"><input name="published" type="checkbox" checked={draft.published} onChange={change}/> انشر البطاقة للعامة بعد مراجعة المصدر والنص</label>
      <div className="flex flex-wrap gap-2"><Button onClick={inspect}>معاينة</Button><Button variant="primary" disabled={!preview||busy||version===null} onClick={()=>save()}>حفظ النسخة</Button></div>
      {preview&&<div className="mt-3"><CardPreview template={preview}/></div>}
      {message&&<p role="status" className="mt-3 text-sm">{message}</p>}
    </Card>
    <Card title="إصدارات الاستوديو">
      {history.map(row=><div key={row.id} className="flex flex-wrap items-center gap-2 py-1 text-sm"><bdi>{row.publishedAt}</bdi><Button disabled={busy||version===row.id||version===null} onClick={()=>{if(window.confirm('استرجاع النسخة دي؟'))save(row.id)}}>استرجاع</Button></div>)}
    </Card>
  </div>
}
