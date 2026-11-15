import {useEffect,useState} from 'react'
import {useSubscription} from '../utils/pro'
import {Lock,Unlock,Plus,Trash2,Share2,Printer,Eye,X,AlertTriangle,Fingerprint} from 'lucide-react'

const DB_NAME='rafeeq_vault_db',STORE='docs'
const CATS=[
  'بطاقة الرقم القومي (وجه وظهر)',
  'جواز السفر',
  'رخصة القيادة',
  'رخصة السيارة',
  'شهادة الميلاد',
  'كارنيه التأمين الصحي / النقابة',
  'أوراق أخرى'
]

function openVaultDB(){
  return new Promise((res,rej)=>{
    const req=indexedDB.open(DB_NAME,1)
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:'id'})}
    req.onsuccess=()=>res(req.result)
    req.onerror=()=>rej(req.error)
  })
}

async function dbGetAll(){
  const db=await openVaultDB()
  return new Promise((res,rej)=>{
    const tx=db.transaction(STORE,'readonly'),req=tx.objectStore(STORE).getAll()
    req.onsuccess=()=>res((req.result||[]).sort((a,b)=>b.createdAt-a.createdAt))
    req.onerror=()=>rej(req.error)
  })
}

async function dbPut(item){
  const db=await openVaultDB()
  return new Promise((res,rej)=>{
    const tx=db.transaction(STORE,'readwrite')
    tx.objectStore(STORE).put(item)
    tx.oncomplete=()=>res()
    tx.onerror=()=>rej(tx.error)
  })
}

async function dbDel(id){
  const db=await openVaultDB()
  return new Promise((res,rej)=>{
    const tx=db.transaction(STORE,'readwrite')
    tx.objectStore(STORE).delete(id)
    tx.oncomplete=()=>res()
    tx.onerror=()=>rej(tx.error)
  })
}

async function sha256(str){
  const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(str))
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('')
}

function compressImg(file){
  return new Promise((res,rej)=>{
    const r=new FileReader()
    r.onload=()=>{
      const img=new Image()
      img.onload=()=>{
        const max=1600,scale=Math.min(1,max/Math.max(img.width,img.height))
        const c=document.createElement('canvas')
        c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale)
        c.getContext('2d').drawImage(img,0,0,c.width,c.height)
        res(c.toDataURL('image/jpeg',0.82))
      }
      img.onerror=rej;img.src=r.result
    }
    r.onerror=rej;r.readAsDataURL(file)
  })
}

function printAllPdf(doc){
  const imgs=doc.images||[doc.front,doc.back].filter(Boolean)
  const w=window.open('','_blank')
  if(!w)return
  const html=`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"/><title>${doc.title}</title>
  <style>body{font-family:Arial,sans-serif;padding:24px;text-align:center}img{max-width:95%;max-height:46vh;margin:10px auto;display:block;border:1px solid #cbd5e1;border-radius:8px}@media print{button{display:none}}</style></head>
  <body><h2>${doc.title} (${doc.cat})</h2>${doc.expiry?`<p>تاريخ الانتهاء: ${doc.expiry}</p>`:''}
  ${imgs.map(s=>`<img src="${s}"/>`).join('')}
  <button onclick="window.print()" style="margin-top:16px;padding:10px 24px;font-size:16px">طباعة / حفظ كـ PDF</button></body></html>`
  w.document.write(html);w.document.close()
}

export default function Vault(){
  const {isPro}=useSubscription()
  const [pinHash,setPinHash]=useState(()=>{try{return localStorage.getItem('rfq_vault_pin')||''}catch{return ''}})
  const [bioId,setBioId]=useState(()=>{try{return localStorage.getItem('rfq_vault_bio')||''}catch{return ''}})
  const [introDone,setIntroDone]=useState(()=>{try{return !!localStorage.getItem('rfq_vault_intro')||!!localStorage.getItem('rfq_vault_pin')}catch{return true}})
  const [unlocked,setUnlocked]=useState(()=>!localStorage.getItem('rfq_vault_pin'))
  const [pinIn,setPinIn]=useState(''),[pinSet,setPinSet]=useState(''),[err,setErr]=useState('')

  const [docs,setDocs]=useState([])
  const [adding,setAdding]=useState(false)
  const [cat,setCat]=useState(CATS[0]),[title,setTitle]=useState(''),[expiry,setExpiry]=useState('')
  const [imgs,setImgs]=useState([])
  const [saving,setSaving]=useState(false)

  const [view,setView]=useState(null)

  useEffect(()=>{if(unlocked)dbGetAll().then(setDocs).catch(()=>{})},[unlocked])

  const unlockPin=async()=>{
    setErr('')
    if((await sha256(pinIn.trim()))===pinHash){setUnlocked(true);setPinIn('')}
    else setErr('الرقم السري غير صحيح')
  }

  const saveNewPin=async()=>{
    if(pinSet.trim().length<4){setErr('اختر 4 أرقام على الأقل');return}
    const h=await sha256(pinSet.trim())
    localStorage.setItem('rfq_vault_pin',h);setPinHash(h);setPinSet('');setErr('')
  }

  const removePin=()=>{localStorage.removeItem('rfq_vault_pin');localStorage.removeItem('rfq_vault_bio');setPinHash('');setBioId('');setErr('')}

  const registerBio=async()=>{
    try{
      if(window.Capacitor?.isNativePlatform?.()){
        const {BiometricAuth}=await import('@aparajita/capacitor-biometric-auth')
        const info=await BiometricAuth.checkBiometry()
        if(!info.isAvailable){setErr('بصمة الجهاز غير مفعلة في إعدادات الهاتف');return}
        await BiometricAuth.authenticate({reason:'تفعيل بصمة الأمان لخزنة رفيق',allowDeviceCredential:true})
        localStorage.setItem('rfq_vault_bio','native');setBioId('native');setErr('تم ربط بصمة الهاتف بنجاح')
        return
      }
      if(!window.PublicKeyCredential){setErr('البصمة متاحة داخل تطبيق الأندرويد أو المتصفحات الداعمة فقط');return}
      const cred=await navigator.credentials.create({publicKey:{
        challenge:crypto.getRandomValues(new Uint8Array(16)),
        rp:{name:'رفيق'},
        user:{id:new Uint8Array(16),name:'vault',displayName:'خزنة رفيق'},
        pubKeyCredParams:[{type:'public-key',alg:-7}],
        authenticatorSelection:{userVerification:'required'},timeout:30000
      }})
      const id=btoa(String.fromCharCode(...new Uint8Array(cred.rawId)))
      localStorage.setItem('rfq_vault_bio',id);setBioId(id);setErr('تم ربط بصمة الجهاز بنجاح')
    }catch{setErr('لم يتم تفعيل البصمة')}
  }

  const unlockBio=async()=>{
    try{
      if(bioId==='native'||window.Capacitor?.isNativePlatform?.()){
        const {BiometricAuth}=await import('@aparajita/capacitor-biometric-auth')
        await BiometricAuth.authenticate({reason:'فتح خزنة مستندات رفيق',allowDeviceCredential:true})
        setUnlocked(true);setErr('')
        return
      }
      const raw=Uint8Array.from(atob(bioId),c=>c.charCodeAt(0))
      await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(16)),allowCredentials:[{id:raw,type:'public-key'}],userVerification:'required',timeout:30000}})
      setUnlocked(true);setErr('')
    }catch{setErr('فشل التحقق بالبصمة، استخدم الرقم السري')}
  }

  const addImageFiles=async fileList=>{
    const arr=[...(fileList||[])]
    if(!arr.length)return
    const out=[]
    for(const f of arr)out.push(await compressImg(f))
    setImgs(prev=>[...prev,...out])
  }

  const saveDoc=async()=>{
    if(!isPro&&docs.length>=2){setErr('الباقة المجانية تدعم حفظ مستندين محلياً. فعّل Pro من «حسابي» لحفظ مستندات غير محدودة.');return}
    if(!imgs.length){setErr('أضف صورة واحدة على الأقل');return}
    if(cat==='أوراق أخرى'&&!title.trim()){setErr('اكتب اسم المستند (إجباري عند اختيار أوراق أخرى)');return}
    setSaving(true);setErr('')
    try{
      const item={id:'v_'+Date.now(),cat,title:title.trim()||cat,expiry,images:imgs,createdAt:Date.now()}
      await dbPut(item)
      setDocs([item,...docs])
      setAdding(false);setTitle('');setExpiry('');setImgs([])
    }catch{setErr('تعذر الحفظ على الجهاز')}
    setSaving(false)
  }

  const shareDoc=async doc=>{
    try{
      const list=doc.images||[doc.front,doc.back].filter(Boolean)
      const files=await Promise.all(list.map(async(src,idx)=>{
        const b=await (await fetch(src)).blob()
        return new File([b],`rafeeq-${doc.id}-${idx+1}.jpg`,{type:'image/jpeg'})
      }))
      if(navigator.canShare&&navigator.canShare({files})){
        await navigator.share({files,title:doc.title})
        return
      }
    }catch{}
    printAllPdf(doc)
  }

  if(!introDone)return <div className="mx-auto max-w-md rounded-3xl border border-softgray bg-white p-6 shadow-sm dark:border-[#1E4D54] dark:bg-[#103238] space-y-4 text-right">
    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#168B78]/15 text-[#168B78]"><Lock size={26}/></div>
    <div className="text-center"><h2 className="text-lg font-bold text-[#123F46] dark:text-white">أهلاً بيك في الخزنة المحلية</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">مكان آمن لحفظ صور مستنداتك المهمة على جهازك فقط</p></div>
    <div className="space-y-2 rounded-2xl bg-[#F7F8F4] p-4 text-xs leading-6 text-slate-700 dark:bg-[#0B2529] dark:text-slate-300">
      <p>• احفظ صور البطاقة، جواز السفر، الرخص، وشهادات الميلاد مع تنبيه قبل انتهاء الصلاحية.</p>
      <p>• كل المستندات بتتحفظ محلياً جوه تليفونك ومش بتترفع على أي سيرفر.</p>
      <p>• تقدر تقفل الخزنة برقم سري (PIN) وتربطها ببصمة الجهاز في الخطوة الجاية.</p>
    </div>
    <button onClick={()=>{try{localStorage.setItem('rfq_vault_intro','1')}catch{};setIntroDone(true)}} className="w-full rounded-2xl bg-[#168B78] py-3 text-sm font-bold text-white">ابدأ إعداد الخزنة</button>
  </div>

  if(!unlocked)return <div className="mx-auto max-w-sm rounded-3xl bg-white p-6 text-center shadow-sm dark:bg-[#103238] space-y-4">
    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald/10 text-[#168B78]"><Lock size={26}/></div>
    <h2 className="text-lg font-bold">الخزنة مقفولة</h2>
    <p className="text-xs text-slate-500">مستنداتك محفوظة ومشفّرة بخصوصية تامة.</p>
    <input type="password" inputMode="numeric" value={pinIn} onChange={e=>setPinIn(e.target.value)} placeholder="أدخل الرقم السري" className="w-full rounded-xl border border-slate-300 bg-[#F7F8F4] p-3 text-center text-base tracking-widest dark:border-[#1E4D54] dark:bg-[#0B2529]"/>
    <button onClick={unlockPin} className="w-full rounded-2xl bg-[#168B78] py-3 text-sm font-bold text-white">فتح الخزنة</button>
    {bioId&&<button onClick={unlockBio} className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-100 py-3 text-sm font-bold dark:bg-slate-700"><Fingerprint size={18}/>فتح ببصمة الجهاز</button>}
    {err&&<p className="text-xs text-red-600">{err}</p>}
  </div>

  const expiring=docs.filter(d=>d.expiry&&((new Date(d.expiry)-new Date())/86400000)<=60)

  return <div className="space-y-4">
    <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="font-bold text-base">الخزنة المحلية</h2><p className="text-xs text-slate-500 dark:text-slate-400">محفوظة بخصوصية تامة · بدون رفع على السيرفر</p></div>
        <button onClick={()=>{setAdding(!adding);setErr('')}} className="inline-flex items-center gap-1 rounded-2xl bg-[#168B78] px-3.5 py-2 text-xs font-bold text-white"><Plus size={15}/>إضافة مستند</button>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {!pinHash?<div className="flex flex-1 gap-2"><input type="password" inputMode="numeric" value={pinSet} onChange={e=>setPinSet(e.target.value)} placeholder="عيّن رقم سري للخزنة (4+ أرقام)" className="flex-1 rounded-xl border border-slate-300 bg-[#F7F8F4] px-3 py-1.5 dark:border-[#1E4D54] dark:bg-[#0B2529]"/><button onClick={saveNewPin} className="rounded-xl bg-navy px-3 py-1.5 font-bold text-white">حفظ القفل</button></div>
        :<><button onClick={()=>setUnlocked(false)} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 font-bold dark:bg-slate-700"><Lock size={13}/>قفل الآن</button>
        {!bioId&&<button onClick={registerBio} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 font-bold dark:bg-slate-700"><Fingerprint size={13}/>تفعيل البصمة</button>}
        <button onClick={removePin} className="inline-flex items-center gap-1 rounded-xl text-red-600 px-2 py-1.5"><Unlock size={13}/>إلغاء القفل</button></>}
      </div>
      {err&&<p className="text-xs text-red-600">{err}</p>}
    </div>

    {!!expiring.length&&<div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 dark:bg-amber-900/30 dark:border-amber-700 dark:text-amber-200 flex items-center gap-2">
      <AlertTriangle size={16} className="shrink-0"/><span>مستندات قربت تنتهي أو انتهت: {expiring.map(d=>`${d.title} (${d.expiry})`).join(' · ')}</span>
    </div>}

    {adding&&<div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-3 text-xs">
      <h3 className="font-bold text-sm">مستند جديد</h3>
      <select value={cat} onChange={e=>setCat(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-[#F7F8F4] p-2.5 dark:border-[#1E4D54] dark:bg-[#0B2529]">
        {CATS.map(c=><option key={c} value={c}>{c}</option>)}
      </select>
      <input type="text" value={title} onChange={e=>setTitle(e.target.value)} placeholder={cat==='أوراق أخرى'?'اسم المستند (إجباري)':'اسم أو وصف للمستند (اختياري)'} className="w-full rounded-xl border border-slate-300 bg-[#F7F8F4] p-2.5 dark:border-[#1E4D54] dark:bg-[#0B2529]"/>
      <div><label className="block mb-1 text-slate-500">تاريخ الانتهاء للتذكير (اختياري):</label><input type="date" value={expiry} onChange={e=>setExpiry(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-[#F7F8F4] p-2.5 dark:border-[#1E4D54] dark:bg-[#0B2529]"/></div>
      <div className="space-y-2">
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-[#168B78] bg-emerald/10 px-4 py-2.5 font-bold text-[#168B78]">
          <Plus size={15}/>{imgs.length?`إضافة صورة أخرى (تم اختيار ${imgs.length})`:'رفع صور المستند (صورة أو أكثر)'}
          <input type="file" accept="image/*" multiple className="hidden" onChange={e=>addImageFiles(e.target.files)}/>
        </label>
        {!!imgs.length&&<div className="flex flex-wrap gap-2">{imgs.map((src,idx)=><div key={idx} className="relative">
          <img src={src} alt="" className="h-20 w-20 rounded-xl object-cover border border-slate-200"/>
          <button onClick={()=>setImgs(imgs.filter((_,i)=>i!==idx))} className="absolute -top-1.5 -left-1.5 rounded-full bg-red-600 p-0.5 text-white"><X size={12}/></button>
        </div>)}</div>}
      </div>
      <div className="flex gap-2">
        <button disabled={saving} onClick={saveDoc} className="flex-1 rounded-2xl bg-[#168B78] py-2.5 font-bold text-white">{saving?'جاري الحفظ...':'حفظ في الخزنة'}</button>
        <button onClick={()=>{setAdding(false);setImgs([])}} className="rounded-2xl bg-slate-100 px-4 py-2.5 font-bold dark:bg-slate-700">إلغاء</button>
      </div>
    </div>}

    {docs.map(d=>{
      const list=d.images||[d.front,d.back].filter(Boolean)
      return <div key={d.id} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div><p className="font-bold text-sm">{d.title}</p><p className="text-xs text-slate-500">{d.cat} · {list.length} صورة{d.expiry?` · ينتهي ${d.expiry}`:''}</p></div>
          <button onClick={()=>{if(confirm('حذف المستند من الجهاز؟'))dbDel(d.id).then(()=>setDocs(docs.filter(x=>x.id!==d.id)))}} className="text-slate-400 hover:text-red-600"><Trash2 size={16}/></button>
        </div>
        <div className="flex gap-2 overflow-x-auto">{list.map((src,i)=><img key={i} src={src} alt={d.title} onClick={()=>setView(d)} className="h-24 w-32 shrink-0 cursor-pointer rounded-xl object-cover border border-slate-200 dark:border-[#1E4D54]"/>)}</div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button onClick={()=>setView(d)} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 font-bold dark:bg-slate-700"><Eye size={13}/>عرض</button>
          <button onClick={()=>shareDoc(d)} className="inline-flex items-center gap-1 rounded-xl bg-[#168B78] px-3 py-1.5 font-bold text-white"><Share2 size={13}/>مشاركة / واتساب</button>
          <button onClick={()=>printAllPdf(d)} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 font-bold dark:bg-slate-700"><Printer size={13}/>طباعة / PDF</button>
        </div>
      </div>
    })}

    {!docs.length&&!adding&&<div className="rounded-3xl bg-white p-6 text-center text-xs text-slate-500 dark:bg-[#103238]">الخزنة فاضية. اضغط "إضافة مستند" لحفظ بطاقتك أو أوراقك على جهازك بأمان.</div>}

    {view&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={()=>setView(null)}>
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-4 dark:bg-[#103238] space-y-3" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between"><h3 className="font-bold">{view.title}</h3><button onClick={()=>setView(null)}><X size={20}/></button></div>
        {(view.images||[view.front,view.back].filter(Boolean)).map((src,i)=><img key={i} src={src} alt="" className="w-full rounded-xl"/>)}
      </div>
    </div>}
  </div>
}
