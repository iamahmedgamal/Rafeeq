import { useEffect, useState } from 'react'
import { collection, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query } from 'firebase/firestore'
import { db } from '../firebase'
import { ASSET_SIZES, profileAssets } from '../utils/profileAssets'
import { adminApi } from './api'
import { Button, Card, PageHeader, inputCls } from './ui'

const empty={name:'',kind:'avatar',image:'',access:'free',enabled:false,motion:''}
const starters=[
  {id:'studio_nile-sail',name:'شراع النيل',kind:'avatar',file:'nile-sail.jpg',access:'free'},
  {id:'studio_mint-compass',name:'بوصلة النعناع',kind:'frame',file:'mint-compass.png',access:'pro',motion:'pulse'},
  {id:'studio_mint-horizon',name:'أفق النيل',kind:'background',file:'mint-horizon.jpg',access:'free'}
]

export default function AdminProfileAssets() {
  const [assets,setAssets]=useState([])
  const [history,setHistory]=useState([])
  const [version,setVersion]=useState(null)
  const [draft,setDraft]=useState(empty)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const refresh=async()=>{
    try{
      const [head,versions]=await Promise.all([
        getDocFromServer(doc(db,'settings','profileAssets')),
        getDocsFromServer(query(collection(db,'settings','profileAssets','versions'),orderBy('publishedAt','desc'),limit(10)))
      ])
      const id=head.data()?.version||''
      const rows=versions.docs.map(row=>({id:row.id,...row.data()}))
      setAssets(profileAssets(rows.find(row=>row.id===id)?.value||head.data())?.assets||[])
      setHistory(rows);setVersion(id)
    }catch{setVersion(null);setMessage('الأصول وإصداراتها ما اتحمّلوش.')}
  }
  useEffect(()=>{refresh()},[])
  const addStarters=async()=>{
    const missing=starters.filter(item=>!assets.some(asset=>asset.id===item.id))
    if(busy||version===null||!missing.length)return
    if(assets.length+missing.length>12){setMessage('مفيش مساحة للمجموعة جوه حد الـ12 أصل.');return}
    setBusy(true)
    try{
      const templates=await Promise.all(missing.map(async({file,...item})=>{
        const response=await fetch('/profile-starter/'+file)
        if(!response.ok)throw new Error('asset unavailable')
        const blob=await response.blob()
        const image=await new Promise((resolve,reject)=>{
          const reader=new FileReader()
          reader.onload=()=>resolve(reader.result)
          reader.onerror=reject
          reader.readAsDataURL(blob)
        })
        return {...item,image,enabled:false}
      }))
      const value=profileAssets({schemaVersion:1,assets:[...assets,...templates]})
      if(!value)throw new Error('invalid asset')
      const result=await adminApi('/api/account',{action:'publish_settings',kind:'profileAssets',baseVersion:version,value})
      if(result.ok)await refresh()
      setMessage(result.ok?'المجموعة اتحفظت كمسودات. افتح كل أصل لمعاينته وإتاحته.':result.error)
    }catch{setMessage('المجموعة ما اتحفظتش. جرّب تاني.')}
    finally{setBusy(false)}
  }
  const upload=async event=>{
    const file=event.target.files?.[0]
    event.target.value=''
    if(!file)return
    if(file.size>10*1048576||!['image/jpeg','image/png','image/webp'].includes(file.type)){
      setMessage('اختار صورة JPG أو PNG أو WebP أقل من 10 ميجابايت.')
      return
    }
    let image
    setBusy(true)
    try{
      image=await createImageBitmap(file)
      const {width,height}=ASSET_SIZES[draft.kind]
      const scale=Math.max(width/image.width,height/image.height)
      const canvas=document.createElement('canvas')
      canvas.width=width;canvas.height=height
      const context=canvas.getContext('2d')
      if(draft.kind!=='frame'){context.fillStyle='#fff';context.fillRect(0,0,width,height)}
      context.drawImage(image,(width-image.width*scale)/2,(height-image.height*scale)/2,image.width*scale,image.height*scale)
      if(draft.kind==='frame'&&context.getImageData(width/2,height/2,1,1).data[3]>=128)throw new Error('opaque frame')
      const data=canvas.toDataURL(draft.kind==='frame'?'image/png':'image/jpeg',0.73)
      const item={...draft,id:draft.id||'studio_'+crypto.randomUUID(),image:data}
      if(!profileAssets({schemaVersion:1,assets:[{...item,name:item.name||'معاينة'}]}))throw new Error('invalid image')
      setDraft(item);setMessage('الصورة جاهزة للمعاينة.')
    }catch{setMessage('اتأكد من صيغة الصورة وحجمها. الإطار محتاج خلفية شفافة.')}
    finally{image?.close();setBusy(false)}
  }
  const save=async restore=>{
    if(busy||version===null)return
    const value=profileAssets({schemaVersion:1,assets:[...assets.filter(row=>row.id!==draft.id),draft]})
    if(!restore&&!value){setMessage('اكتب اسم وارفع صورة مناسبة. الحد الأقصى 12 أصل.');return}
    setBusy(true)
    try{
      const result=await adminApi('/api/account',{action:'publish_settings',kind:'profileAssets',baseVersion:version,...(restore?{version:restore}:{value})})
      if(result.ok){setDraft(empty);await refresh()}
      setMessage(result.ok?'اتحفظ إصدار جديد.':result.error)
    }finally{setBusy(false)}
  }
  return <div className="space-y-4">
    <PageHeader title="استوديو أصول البروفايل" subtitle="اختار صورة أو إطار أو خلفية. التطبيق بيقصّ الصورة من النص ويظبط مقاسها قبل المعاينة." actions={<Button onClick={refresh}>تحديث</Button>}/>
    <Card title="الأصول">
      <div className="flex flex-wrap gap-2"><Button onClick={()=>setDraft(empty)}>أصل جديد</Button><Button disabled={busy||version===null||starters.every(item=>assets.some(row=>row.id===item.id))} onClick={addStarters}>أضف مجموعة النيل كمسودات</Button>{assets.map(row=><Button key={row.id} onClick={()=>setDraft(row)}>{row.name} · {row.enabled?'منشور':'مسودة'}</Button>)}</div>
    </Card>
    <Card title="تحرير ومعاينة">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">الاسم<input className={inputCls} maxLength={60} value={draft.name} onChange={event=>setDraft(old=>({...old,name:event.target.value}))}/></label>
        <label className="text-sm">النوع<select className={inputCls} value={draft.kind} onChange={event=>setDraft(old=>({...old,kind:event.target.value,image:'',motion:''}))} disabled={busy||Boolean(draft.id)}>{Object.entries(ASSET_SIZES).map(([kind,row])=><option key={kind} value={kind}>{row.label}</option>)}</select></label>
        {draft.kind!=='background'&&<label className="text-sm">الحركة<select className={inputCls} value={draft.motion||''} onChange={event=>setDraft(old=>({...old,motion:event.target.value}))}><option value="">ثابت</option><option value="pulse">حركة خفيفة عند الظهور</option></select></label>}
        <label className="text-sm">مسموح لمين<select className={inputCls} value={draft.access} onChange={event=>setDraft(old=>({...old,access:event.target.value}))}><option value="free">الكل</option><option value="pro">Pro</option></select></label>
        <label className="text-sm">رفع صورة<input className="block w-full min-w-0" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={upload}/></label>
      </div>
      {draft.image&&<img key={draft.motion||'static'} alt="معاينة الأصل" src={draft.image} className={`my-3 max-h-40 max-w-full rounded-xl bg-paper dark:bg-night ${draft.motion?'rf-pop':''}`}/>}
      <label className="my-3 flex gap-2 text-sm"><input type="checkbox" checked={draft.enabled} onChange={event=>setDraft(old=>({...old,enabled:event.target.checked}))}/> إتاحة الاختيار</label>
      <Button variant="primary" disabled={busy||version===null||!draft.name||!draft.image} onClick={()=>save()}>حفظ الإصدار</Button>
      {message&&<p role="status" className="mt-2 text-sm">{message}</p>}
    </Card>
    <Card title="الإصدارات">
      {history.map(row=><div key={row.id} className="flex flex-wrap items-center gap-2 text-sm"><bdi>{row.publishedAt}</bdi><Button disabled={busy||version===row.id} onClick={()=>{if(window.confirm('ترجع للإصدار ده؟'))save(row.id)}}>استرجاع</Button></div>)}
    </Card>
  </div>
}
