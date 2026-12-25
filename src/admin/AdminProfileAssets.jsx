import {resolveStudioSnapshot} from './studioSnapshot'
import {readSettingsVersionPage} from './settingsVersionPages'
import {versionPublishedAt} from './versionRowText'
import { useEffect, useRef, useState } from 'react'
import { doc, getDocFromServer } from 'firebase/firestore'
import { db } from '../firebase'
import { ASSET_SIZES, profileAssets } from '../utils/profileAssets'
import { adminApi } from './api'
import ConfirmModal from '../components/ui/ConfirmModal'
import { confirmAction } from './confirmAction'
import {useAdminDraftProtection} from './useAdminDraftProtection'
import { Button, Card, PageHeader, inputCls } from './ui'
import { adminDir, adminText } from './adminI18n.js'

const empty={name:'',kind:'avatar',image:'',access:'free',enabled:false,motion:''}
const starters=[
  {id:'studio_nile-sail',name:'شراع النيل',kind:'avatar',file:'nile-sail.jpg',access:'free'},
  {id:'studio_mint-compass',name:'بوصلة النعناع',kind:'frame',file:'mint-compass.png',access:'pro',motion:'pulse'},
  {id:'studio_mint-horizon',name:'أفق النيل',kind:'background',file:'mint-horizon.jpg',access:'free'}
]

export default function AdminProfileAssets({lang='ar'}={}) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [assets,setAssets]=useState([])
  const [history,setHistory]=useState([])
  const [version,setVersion]=useState(null)
  const [draft,setDraft]=useState(empty)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [loading,setLoading]=useState(true),[review,setReview]=useState(null),[reviewError,setReviewError]=useState('')
  const lock=useRef(false),historyLock=useRef(false),historyEpoch=useRef(0)
  const [historyCursor,setHistoryCursor]=useState(null),[historyMore,setHistoryMore]=useState(false),[historyState,setHistoryState]=useState('idle')
  const dirty=JSON.stringify(draft)!==JSON.stringify(assets.find(row=>row.id===draft.id)||empty)
  useAdminDraftProtection(dirty,busy)
  // Async and returning a real boolean: the dashboard's dialog replaces window.confirm, whose buttons come from the
  // browser's language. busy/loading still answer no without asking, exactly as before (25 Dec 2026).
  const abandon=async()=>{if(busy||loading)return false;if(!dirty)return true;return await confirmAction({message: at('فيه أصل بمسودة غير محفوظة. تسيب التغييرات دي؟')})}
  const choose=async row=>{if(await abandon())setDraft(row||empty)}
  const refresh=async()=>{
    historyEpoch.current++
    setLoading(true);setVersion(null)
    try{
      const [head,versions]=await Promise.all([
        getDocFromServer(doc(db,'settings','profileAssets')),
        readSettingsVersionPage('profileAssets')
      ])
      const id=head.data()?.version||''
      const rows=versions.rows
      const config=await resolveStudioSnapshot(head.exists()?head.data():null,rows,async version=>(await getDocFromServer(doc(db,'settings','profileAssets','versions',version))).data()?.value,profileAssets)
      setAssets(config?.assets||[])
      setHistory(rows);setHistoryCursor(versions.cursor);setHistoryMore(versions.more);setHistoryState('ready');setVersion(id)
    }catch{setVersion(null);setMessage(at('الأصول وإصداراتها ما اتحمّلوش. الحفظ مقفول ومسودتك لسه موجودة.'))}finally{setLoading(false)}
  }
  const loadHistory=async(append=false)=>{
    if(historyLock.current||busy||loading||review)return
    historyLock.current=true;const epoch=historyEpoch.current;setHistoryState('loading')
    try{const page=await readSettingsVersionPage('profileAssets',append?historyCursor:null);if(epoch!==historyEpoch.current)return;setHistory(previous=>append?[...new Map([...previous,...page.rows].map(row=>[row.id,row])).values()]:page.rows);setHistoryCursor(page.cursor);setHistoryMore(page.more);setHistoryState('ready')}
    catch{if(epoch===historyEpoch.current)setHistoryState('error')}finally{historyLock.current=false}
  }
  useEffect(()=>{refresh()},[])
  const addStarters=async()=>{
    const missing=starters.filter(item=>!assets.some(asset=>asset.id===item.id))
    if(lock.current||busy||loading||review||version===null||!missing.length)return
    if(assets.length+missing.length>12){setMessage(at('مفيش مساحة للمجموعة جوه حد الـ12 أصل.'));return}
    lock.current=true;setBusy(true)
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
      setReviewError('');setReview({type:'starters',value,baseVersion:version,title:at('إضافة مجموعة النيل كمسودات'),items:templates})
    }catch{setMessage(at('المجموعة ما اتحضّرتش. مفيش حفظ حصل. جرّب تاني.'))}
    finally{lock.current=false;setBusy(false)}
  }
  const upload=async event=>{
    const file=event.target.files?.[0]
    event.target.value=''
    if(!file||lock.current||busy||loading||review)return
    if(file.size>10*1048576||!['image/jpeg','image/png','image/webp'].includes(file.type)){
      setMessage(at('اختار صورة JPG أو PNG أو WebP أقل من 10 ميجابايت.'))
      return
    }
    let image
    lock.current=true;setBusy(true)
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
      setDraft(item);setMessage(at('الصورة جاهزة للمعاينة.'))
    }catch{setMessage(at('اتأكد من صيغة الصورة وحجمها. الإطار محتاج خلفية شفافة.'))}
    finally{image?.close();lock.current=false;setBusy(false)}
  }
  const propose=restore=>{
    if(lock.current||busy||loading||version===null)return
    const value=profileAssets({schemaVersion:1,assets:[...assets.filter(row=>row.id!==draft.id),draft]})
    if(!restore&&!value){setMessage(at('اكتب اسم وارفع صورة مناسبة. الحد الأقصى 12 أصل.'));return}
    const selected=restore?history.find(row=>row.id===restore):null
    if(restore&&!selected){setMessage(at('الإصدار مش موجود في السجل المحمّل.'));return}
    setReviewError('');setReview({type:restore?'restore':'asset',restore,restoreValue:selected?.value,value,baseVersion:version,title:restore?at('استرجاع إصدار الأصول'):at('حفظ الأصل: {name}',{name:at(draft.name)}),items:restore?(selected.value?.assets||[]):[draft],publishedAt:selected?.publishedAt})
  }
  const save=async()=>{
    if(lock.current||!review||reviewError)return
    lock.current=true;setBusy(true)
    const approved=review
    try{
      const result=await adminApi('/api/account',{action:'publish_settings',kind:'profileAssets',baseVersion:approved.baseVersion,...(approved.restore?{version:approved.restore,expectedRestoreValue:approved.restoreValue}:{value:approved.value})})
      if(result.ok){if(approved.type!=='starters')setDraft(empty);setReview(null);await refresh();setMessage(result.version?at('اتحفظ إصدار جديد. معرّف النسخة: {version}.',{version:result.version}):at('اتحفظ إصدار جديد.'))}
      else setReviewError(result.error||at('تعذر الحفظ. ألغِ المراجعة وحدّث المصدر قبل المحاولة.'))
    }finally{lock.current=false;setBusy(false)}
  }
  const startersMissing=starters.filter(item=>!assets.some(row=>row.id===item.id)).length
  return <div className="space-y-4" dir={adminDir(lang)}>
    <PageHeader title={at('ملفات البروفايل')} subtitle={at('اختار صورة أو إطار أو خلفية. التطبيق بيقصّ الصورة من النص ويظبط مقاسها قبل المعاينة.')} actions={<Button disabled={busy||loading||!!review} onClick={async()=>{if(await abandon()){setDraft(empty);refresh()}}}>{at(at('تحديث'))}</Button>}/>
    <fieldset disabled={busy||loading||!!review} className="min-w-0 space-y-4">
    <Card title={at('الأصول')}>
      <div className="flex flex-wrap gap-2"><Button onClick={()=>choose(null)}>{at(at('أصل جديد'))}</Button><Button disabled={busy||version===null||!startersMissing} onClick={addStarters}>{at('أضف مجموعة النيل كمسودات ({n} من {total} لسه مش مضافة)',{n:startersMissing,total:starters.length})}</Button>{assets.map(row=><Button key={row.id} onClick={()=>choose(row)}>{at(row.name)} · {row.enabled?at('منشور'):at('مسودة')}</Button>)}</div>
    </Card>
    <Card title={at('تحرير ومعاينة')}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">{at(at('الاسم'))}<input className={inputCls} maxLength={60} value={draft.name} onChange={event=>setDraft(old=>({...old,name:event.target.value}))}/></label>
        <label className="text-sm">{at(at('النوع'))}<select className={inputCls} value={draft.kind} onChange={event=>setDraft(old=>({...old,kind:event.target.value,image:'',motion:''}))} disabled={busy||Boolean(draft.id)}>{Object.entries(ASSET_SIZES).map(([kind,row])=><option key={kind} value={kind}>{at(row.label)}</option>)}</select></label>
        {draft.kind!=='background'&&<label className="text-sm">{at(at('الحركة'))}<select className={inputCls} value={draft.motion||''} onChange={event=>setDraft(old=>({...old,motion:event.target.value}))}><option value="">{at(at('ثابت'))}</option><option value="pulse">{at(at('حركة خفيفة عند الظهور'))}</option></select></label>}
        <label className="text-sm">{at(at('مسموح لمين'))}<select className={inputCls} value={draft.access} onChange={event=>setDraft(old=>({...old,access:event.target.value}))}><option value="free">{at(at('الكل'))}</option><option value="pro">Pro</option></select></label>
        <label className="text-sm">{at(at('رفع صورة'))}<input className="peer sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={upload}/><span className="mt-1 inline-flex min-h-11 w-fit cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-disabled:cursor-not-allowed peer-disabled:opacity-70 peer-disabled:cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-[13px] font-semibold text-nile transition-colors hover:bg-paper sm:min-h-9 sm:py-1.5 dark:border-night-line dark:bg-night-2 dark:text-slate-200 dark:hover:bg-night">{at(at('اختيار صورة'))}</span></label>
      </div>
      {draft.image&&<img key={draft.motion||'static'} alt={at('معاينة الأصل')} src={draft.image} className={`my-3 max-h-40 max-w-full rounded-xl bg-paper dark:bg-night ${draft.motion?'rf-pop':''}`}/>}
      <label className="my-3 flex gap-2 text-sm accent-brand"><input type="checkbox" checked={draft.enabled} onChange={event=>setDraft(old=>({...old,enabled:event.target.checked}))}/> {at('إتاحة الاختيار')}</label>
      <Button variant="primary" disabled={busy||version===null||!draft.name||!draft.image} onClick={()=>propose()}>{at(at('حفظ الإصدار'))}</Button>
      {(version===null||!draft.name||!draft.image)&&<p role="status" className="mt-2 text-xs font-bold text-amber-700 dark:text-amber-300">{version===null?at('الحفظ مقفول: الأصول ما اتحمّلتش من الخادم. اضغط «تحديث».'):!draft.name?at('اكتب اسم الأصل الأول.'):at('ارفع صورة الأول.')}</p>}
      {message&&<p role="status" className="mt-2 text-sm">{message}</p>}
    </Card>
    <Card title={at('الإصدارات')}>
      {historyState==='ready'&&!history.length&&<p className="mb-2 rounded-xl bg-paper p-2 text-xs font-bold dark:bg-night">{at(at('مفيش إصدارات محفوظة لسه · الاستوديو شغال بالأصول الأساسية.'))}</p>}
      {(historyState==='ready'||history.length>0)&&<p className="text-xs" title={at('15 في الدفعة. ترتيب تاريخ النشر والهوية. السجل بدون تاريخ نشر مش ضمن القراءة، والدفعات مش لقطة ثابتة. تحميل التاريخ مش بيستبدل المسودة.')}>{at('محمّل {n} إصدار.',{n:history.length})}</p>}<div className="my-2 flex flex-wrap gap-2"><Button disabled={historyState==='loading'} onClick={()=>loadHistory(false)}>{at(at('تحديث سجل الإصدارات'))}</Button>{historyMore&&<Button disabled={historyState==='loading'} onClick={()=>loadHistory(true)}>{at(at('تحميل 15 إصدار إضافي'))}</Button>}</div>{historyState==='loading'&&<p role="status">{at(at('لسه ما اتقرأش: تاريخ الإصدارات.'))}</p>}{historyState==='error'&&<p role="alert">{at(at('التاريخ ما اتحمّلش. النتائج السابقة والمؤشر محفوظين، جرّب تاني.'))}</p>}
      {history.map(row=><div key={row.id} className="flex flex-wrap items-center gap-2 text-sm"><span className="min-w-0"><bdi className="block">{versionPublishedAt(row.publishedAt,lang)}</bdi><bdi className="block break-all text-xs">{row.id}</bdi></span><Button disabled={busy||version===row.id} onClick={()=>propose(row.id)}>{at(at('استرجاع'))}</Button></div>)}
    </Card>
    </fieldset>
    {loading&&<p role="status">{at(at('جاري تحميل الأصول من الخادم…'))}</p>}
    <ConfirmModal dir={adminDir(lang)} lang={lang} open={!!review} title={review?.title} confirmText={at('تأكيد حفظ الإصدار')} confirmDisabled={busy||!!reviewError} cancelDisabled={busy} error={reviewError} onCancel={()=>{if(!busy)setReview(null)}} onConfirm={save} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-words">{review?.type==='restore'&&<span className="block">{at('الإصدار:')} <bdi>{review.restore}</bdi><bdi className="block">{versionPublishedAt(review.publishedAt,lang)}</bdi> {at('الاسترجاع يستبدل المجموعة كإصدار جديد ويلغي المسودة المفتوحة عند نجاحه. السجل مش بيتحذف.')}</span>}{review?.items?.map(item=><span key={item.id} className="block rounded-xl border p-2"><img src={item.image} alt={at('مراجعة {name}',{name:at(item.name)})} className="mx-auto max-h-24 max-w-full rounded-lg"/><b className="block">{at(item.name)}</b><bdi className="block break-all">{item.id}</bdi><span className="block">{at(ASSET_SIZES[item.kind]?.label||'')} · {item.access==='pro'?'Pro':at('الكل')} · {item.enabled?at('متاح للاختيار'):at('مسودة غير متاحة')} · {item.motion?at('حركة خفيفة'):at('ثابت')}</span></span>)}{review?.type==='starters'&&<span className="block">{at(at('الإضافة كمسودات غير متاحة للاختيار. مسودتك المفتوحة هتفضل موجودة.'))}</span>}<span className="block">{at(at('الإلغاء يحافظ على المسودة. أي إصدار متزامن يوقف الحفظ.'))}</span></span>}/>
  </div>
}

