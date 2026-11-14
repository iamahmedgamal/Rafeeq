import {useEffect,useState} from 'react'
import {Lock,Unlock,Fingerprint,Plus,Trash2,Eye,Share2,Printer,ShieldCheck,X,Image as ImageIcon} from 'lucide-react'

const DB_NAME='rafeeq_vault_db',STORE_NAME='docs'
const CATEGORIES=[
  {id:'id-card',label:'بطاقة الرقم القومي (وجه وظهر)',dual:true},
  {id:'passport',label:'جواز السفر',dual:false},
  {id:'license',label:'رخصة القيادة / السيارة',dual:true},
  {id:'birth',label:'شهادة الميلاد',dual:false},
  {id:'other',label:'أوراق أخرى',dual:false}
]

function openVaultDB(){
  return new Promise((res,rej)=>{
    const req=indexedDB.open(DB_NAME,1)
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE_NAME))req.result.createObjectStore(STORE_NAME,{keyPath:'id'})}
    req.onsuccess=()=>res(req.result)
    req.onerror=()=>rej(req.error)
  })
}
async function dbGetAll(){
  const db=await openVaultDB()
  return new Promise((res,rej)=>{
    const tx=db.transaction(STORE_NAME,'readonly'),req=tx.objectStore(STORE_NAME).getAll()
    req.onsuccess=()=>res((req.result||[]).sort((a,b)=>b.createdAt-a.createdAt))
    req.onerror=()=>rej(req.error)
  })
}
async function dbPut(item){
  const db=await openVaultDB()
  return new Promise((res,rej)=>{
    const tx=db.transaction(STORE_NAME,'readwrite')
    tx.objectStore(STORE_NAME).put(item)
    tx.oncomplete=()=>res()
    tx.onerror=()=>rej(tx.error)
  })
}
async function dbDelete(id){
  const db=await openVaultDB()
  return new Promise((res,rej)=>{
    const tx=db.transaction(STORE_NAME,'readwrite')
    tx.objectStore(STORE_NAME).delete(id)
    tx.oncomplete=()=>res()
    tx.onerror=()=>rej(tx.error)
  })
}

async function hashPin(pin){
  const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('rfq_v52_'+pin))
  return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('')
}

function readAndCompressImage(file,maxDim=1400){
  return new Promise((res,rej)=>{
    const r=new FileReader()
    r.onload=()=>{
      const img=new Image()
      img.onload=()=>{
        const scale=Math.min(1,maxDim/Math.max(img.width,img.height))
        const c=document.createElement('canvas')
        c.width=Math.round(img.width*scale)
        c.height=Math.round(img.height*scale)
        const ctx=c.getContext('2d')
        ctx.drawImage(img,0,0,c.width,c.height)
        res(c.toDataURL('image/jpeg',0.85))
      }
      img.onerror=rej
      img.src=r.result
    }
    r.onerror=rej
    r.readAsDataURL(file)
  })
}

function renderWatermarkedBlob(frontUrl,backUrl,watermarkText){
  return new Promise((res)=>{
    const loadImg=src=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.src=src})
    Promise.all([loadImg(frontUrl),backUrl?loadImg(backUrl):Promise.resolve(null)]).then(([fImg,bImg])=>{
      const w=Math.max(fImg.width,bImg?bImg.width:0)
      const h=fImg.height+(bImg?bImg.height+24:0)
      const c=document.createElement('canvas')
      c.width=w;c.height=h
      const ctx=c.getContext('2d')
      ctx.fillStyle='#FFFFFF'
      ctx.fillRect(0,0,w,h)
      ctx.drawImage(fImg,Math.round((w-fImg.width)/2),0)
      if(bImg)ctx.drawImage(bImg,Math.round((w-bImg.width)/2),fImg.height+24)
      if(watermarkText&&watermarkText.trim()){
        const text=watermarkText.trim()
        ctx.save()
        ctx.fillStyle='rgba(15, 23, 42, 0.24)'
        ctx.font=`bold ${Math.max(22,Math.round(w/22))}px Cairo, Tahoma, sans-serif`
        ctx.textAlign='center'
        ctx.textBaseline='middle'
        const stepY=Math.max(120,Math.round(h/5))
        const stepX=Math.max(220,Math.round(w/2.2))
        for(let y=60;y<h+120;y+=stepY){
          for(let x=0;x<w+200;x+=stepX){
            ctx.save()
            ctx.translate(x,y)
            ctx.rotate(-0.42)
            ctx.fillText(text,0,0)
            ctx.restore()
          }
        }
        ctx.restore()
      }
      c.toBlob(blob=>res(blob),'image/png',0.92)
    })
  })
}

function openPrintPdfWindow(docItem,watermarkText){
  const win=window.open('','_blank','width=850,height=700')
  if(!win){window.print();return}
  const wm=(watermarkText||'').trim()
  const wmLayer=wm?`<div style="position:fixed;inset:0;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:70px;pointer-events:none;z-index:10;overflow:hidden;">${Array.from({length:12}).map(()=>`<span style="transform:rotate(-28deg);font-size:24px;font-weight:700;color:rgba(15,23,42,0.22);white-space:nowrap;">${wm}</span>`).join('')}</div>`:''
  win.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${docItem.title}</title>
  <style>@page{size:A4;margin:14mm}body{font-family:Cairo,Tahoma,sans-serif;text-align:center;color:#0F172A;position:relative;margin:0;padding:16px}
  img{max-width:100%;max-height:44vh;object-fit:contain;border:1px solid #CBD5E1;border-radius:10px;margin:10px auto;display:block}
  h2{margin:0 0 6px;font-size:18px}.meta{font-size:12px;color:#475569;margin-bottom:12px}</style></head>
  <body>${wmLayer}<h2>${docItem.title}</h2><div class="meta">${docItem.categoryLabel}${docItem.expiry?' · الانتهاء: '+docItem.expiry:''}</div>
  ${docItem.frontImage?`<img src="${docItem.frontImage}" alt="الوجه"/>`:''}
  ${docItem.backImage?`<img src="${docItem.backImage}" alt="الظهر"/>`:''}
  <script>window.onload=function(){setTimeout(function(){window.print()},300)}</script></body></html>`)
  win.document.close()
}

export default function Vault(){
  const [pinHash,setPinHash]=useState(()=>{try{return localStorage.getItem('rafeeq_vault_pin')||''}catch{return ''}})
  const [unlocked,setUnlocked]=useState(false)
  const [pinInput,setPinInput]=useState('')
  const [pinConfirm,setPinConfirm]=useState('')
  const [pinErr,setPinErr]=useState('')
  const [bioCredId,setBioCredId]=useState(()=>{try{return localStorage.getItem('rafeeq_vault_bio')||''}catch{return ''}})
  const [docs,setDocs]=useState([])
  const [showAdd,setShowAdd]=useState(false)
  const [catId,setCatId]=useState('id-card')
  const [title,setTitle]=useState('')
  const [expiry,setExpiry]=useState('')
  const [frontImg,setFrontImg]=useState('')
  const [backImg,setBackImg]=useState('')
  const [saving,setSaving]=useState(false)
  const [activeDoc,setActiveDoc]=useState(null)
  const [watermark,setWatermark]=useState('')
  const [shareNote,setShareNote]=useState('')

  useEffect(()=>{if(unlocked){dbGetAll().then(setDocs).catch(()=>{})}},[unlocked])

  const handleSetPin=async(e)=>{
    e.preventDefault();setPinErr('')
    if(pinInput.length<4){setPinErr('الرمز يجب أن يكون 4 أرقام على الأقل');return}
    if(pinInput!==pinConfirm){setPinErr('الرمزان غير متطابقين');return}
    const h=await hashPin(pinInput)
    try{localStorage.setItem('rafeeq_vault_pin',h)}catch{}
    setPinHash(h);setUnlocked(true);setPinInput('');setPinConfirm('')
  }

  const handleVerifyPin=async(e)=>{
    e.preventDefault();setPinErr('')
    const h=await hashPin(pinInput)
    if(h===pinHash){setUnlocked(true);setPinInput('')}
    else setPinErr('الرمز غير صحيح')
  }

  const handleEnableBiometric=async()=>{
    setPinErr('')
    if(!window.PublicKeyCredential){setPinErr('المتصفح لا يدعم البصمة');return}
    try{
      const challenge=new Uint8Array(32);crypto.getRandomValues(challenge)
      const cred=await navigator.credentials.create({
        publicKey:{
          challenge,
          rp:{name:'رفيق - الخزنة المحلية'},
          user:{id:new Uint8Array([1,2,3,4]),name:'rafeeq-vault',displayName:'مستخدم رفيق'},
          pubKeyCredParams:[{type:'public-key',alg:-7}],
          authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required'},
          timeout:60000
        }
      })
      const idStr=btoa(String.fromCharCode(...new Uint8Array(cred.rawId)))
      localStorage.setItem('rafeeq_vault_bio',idStr)
      setBioCredId(idStr)
    }catch{
      setPinErr('تعذر تفعيل بصمة الجهاز على هذا المتصفح')
    }
  }

  const handleBiometricUnlock=async()=>{
    setPinErr('')
    if(!bioCredId||!window.PublicKeyCredential)return
    try{
      const challenge=new Uint8Array(32);crypto.getRandomValues(challenge)
      const rawId=Uint8Array.from(atob(bioCredId),c=>c.charCodeAt(0))
      await navigator.credentials.get({
        publicKey:{challenge,allowCredentials:[{type:'public-key',id:rawId}],userVerification:'required',timeout:60000}
      })
      setUnlocked(true)
    }catch{
      setPinErr('لم تكتمل مصادقة البصمة، استخدم رمز الـ PIN')
    }
  }

  const currentCat=CATEGORIES.find(c=>c.id===catId)||CATEGORIES[0]

  const handleFilePick=async(e,side)=>{
    const f=e.target.files?.[0];if(!f)return
    const dataUrl=await readAndCompressImage(f)
    if(side==='front')setFrontImg(dataUrl)
    else setBackImg(dataUrl)
  }

  const handleSaveDoc=async(e)=>{
    e.preventDefault()
    if(!frontImg)return
    setSaving(true)
    const item={
      id:'vlt_'+Date.now(),
      categoryId:currentCat.id,
      categoryLabel:currentCat.label,
      title:title.trim()||currentCat.label,
      expiry:expiry||'',
      frontImage:frontImg,
      backImage:currentCat.dual?backImg:'',
      createdAt:Date.now()
    }
    await dbPut(item)
    setDocs(prev=>[item,...prev])
    setTitle('');setExpiry('');setFrontImg('');setBackImg('');setShowAdd(false);setSaving(false)
  }

  const handleShareWatermarked=async(docItem)=>{
    setShareNote('')
    const blob=await renderWatermarkedBlob(docItem.frontImage,docItem.backImage,watermark)
    const file=new File([blob],`${docItem.id}.png`,{type:'image/png'})
    if(navigator.canShare&&navigator.canShare({files:[file]})){
      try{await navigator.share({files:[file],title:docItem.title});return}catch{}
    }
    const url=URL.createObjectURL(blob)
    const a=document.createElement('a')
    a.href=url;a.download=`${docItem.title}.png`
    document.body.appendChild(a);a.click();document.body.removeChild(a)
    URL.revokeObjectURL(url)
    setShareNote('تم حفظ الصورة بالعلامة المائية على جهازك، يمكنك إرسالها عبر واتساب الآن.')
  }

  if(!pinHash){
    return <div className="rounded-3xl bg-white p-6 shadow-sm dark:bg-slate-800 space-y-4">
      <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald/15 text-emerald"><ShieldCheck size={22}/></div>
      <div><h2 className="font-bold text-base">إنشاء قفل الخزنة المحلية</h2><p className="text-xs text-slate-500 dark:text-slate-400">كل مستنداتك تُحفظ على جهازك فقط ولا تُرفع لأي سيرفر.</p></div></div>
      <form onSubmit={handleSetPin} className="space-y-3">
        <input type="password" inputMode="numeric" value={pinInput} onChange={e=>setPinInput(e.target.value)} placeholder="أدخل رمز PIN جديد (4 أرقام أو أكثر)" className="w-full rounded-2xl border border-slate-300 bg-[#FAF9F6] p-3 text-sm dark:border-slate-700 dark:bg-slate-900"/>
        <input type="password" inputMode="numeric" value={pinConfirm} onChange={e=>setPinConfirm(e.target.value)} placeholder="تأكيد رمز الـ PIN" className="w-full rounded-2xl border border-slate-300 bg-[#FAF9F6] p-3 text-sm dark:border-slate-700 dark:bg-slate-900"/>
        {pinErr&&<p className="text-xs font-semibold text-red-600">{pinErr}</p>}
        <button type="submit" className="w-full rounded-2xl bg-[#047857] py-3 font-bold text-white text-sm">حفظ القفل وفتح الخزنة</button>
      </form>
    </div>
  }

  if(!unlocked){
    return <div className="rounded-3xl bg-white p-6 shadow-sm dark:bg-slate-800 space-y-4 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-[#FBBF24]"><Lock size={26}/></div>
      <h2 className="font-bold text-lg">الخزنة مقفولة</h2>
      <p className="text-xs text-slate-500 dark:text-slate-400">أدخل رمز الـ PIN لفتح مستنداتك المحفوظة محلياً.</p>
      <form onSubmit={handleVerifyPin} className="space-y-3">
        <input type="password" inputMode="numeric" value={pinInput} onChange={e=>setPinInput(e.target.value)} placeholder="رمز الـ PIN" className="w-full rounded-2xl border border-slate-300 bg-[#FAF9F6] p-3 text-center text-base tracking-widest dark:border-slate-700 dark:bg-slate-900"/>
        {pinErr&&<p className="text-xs font-semibold text-red-600">{pinErr}</p>}
        <button type="submit" className="w-full rounded-2xl bg-[#047857] py-3 font-bold text-white text-sm">فتح الخزنة</button>
      </form>
      {bioCredId&&<button type="button" onClick={handleBiometricUnlock} className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-100 py-3 text-sm font-bold text-navy dark:bg-slate-700 dark:text-white"><Fingerprint size={18}/>فتح ببصمة الجهاز</button>}
    </div>
  }

  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
      <div><h2 className="font-bold text-base">الخزنة المحلية</h2><p className="text-xs text-slate-500 dark:text-slate-400">محفوظة على هذا الجهاز فقط ({docs.length} مستند)</p></div>
      <div className="flex items-center gap-2">
        {!bioCredId&&window.PublicKeyCredential&&<button onClick={handleEnableBiometric} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-navy dark:bg-slate-700 dark:text-white"><Fingerprint size={15}/>تفعيل البصمة</button>}
        <button onClick={()=>setUnlocked(false)} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-navy dark:bg-slate-700 dark:text-white"><Unlock size={15}/>قفل</button>
        <button onClick={()=>setShowAdd(!showAdd)} className="inline-flex items-center gap-1 rounded-xl bg-[#047857] px-3 py-2 text-xs font-bold text-white"><Plus size={15}/>إضافة مستند</button>
      </div>
    </div>
    {pinErr&&<p className="text-xs font-semibold text-red-600 px-2">{pinErr}</p>}

    {showAdd&&<form onSubmit={handleSaveDoc} className="rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-800 space-y-3">
      <h3 className="font-bold text-sm">إضافة مستند للخزنة</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <select value={catId} onChange={e=>setCatId(e.target.value)} className="rounded-xl border border-slate-300 bg-[#FAF9F6] p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900">
          {CATEGORIES.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <input type="text" value={title} onChange={e=>setTitle(e.target.value)} placeholder="اسم مميز للمستند (اختياري)" className="rounded-xl border border-slate-300 bg-[#FAF9F6] p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"/>
      </div>
      <div><label className="block text-xs text-slate-500 mb-1">تاريخ الانتهاء (اختياري للتذكير)</label>
      <input type="date" value={expiry} onChange={e=>setExpiry(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-[#FAF9F6] p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"/></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-emerald/40 bg-emerald/5 p-4 text-xs font-bold text-emerald">
          <ImageIcon size={20}/><span>{frontImg?'تم اختيار صورة الوجه':'ارفع صورة الوجه / المستند'}</span>
          <input type="file" accept="image/*" onChange={e=>handleFilePick(e,'front')} className="hidden"/>
        </label>
        {currentCat.dual&&<label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-emerald/40 bg-emerald/5 p-4 text-xs font-bold text-emerald">
          <ImageIcon size={20}/><span>{backImg?'تم اختيار صورة الظهر':'ارفع صورة الظهر'}</span>
          <input type="file" accept="image/*" onChange={e=>handleFilePick(e,'back')} className="hidden"/>
        </label>}
      </div>
      <button type="submit" disabled={!frontImg||saving} className="w-full rounded-2xl bg-[#047857] py-3 text-sm font-bold text-white disabled:opacity-40">{saving?'جاري الحفظ...':'حفظ في الخزنة'}</button>
    </form>}

    {docs.length===0?<div className="rounded-3xl bg-white p-8 text-center text-sm text-slate-500 dark:bg-slate-800">لا توجد مستندات محفوظة بعد. اضغط "إضافة مستند" لحفظ بطاقتك أو جوازك محلياً.</div>
    :<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {docs.map(d=>{
        const daysLeft=d.expiry?Math.ceil((new Date(d.expiry).getTime()-Date.now())/86400000):null
        return <div key={d.id} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800 space-y-3">
          {d.frontImage&&<img src={d.frontImage} alt={d.title} onClick={()=>{setActiveDoc(d);setWatermark('');setShareNote('')}} className="h-36 w-full cursor-pointer rounded-2xl object-cover border border-slate-200 dark:border-slate-700"/>}
          <div className="flex items-start justify-between gap-2">
            <div><h3 className="font-bold text-sm">{d.title}</h3><p className="text-xs text-slate-500 dark:text-slate-400">{d.categoryLabel}</p></div>
            <button onClick={async()=>{await dbDelete(d.id);setDocs(docs.filter(x=>x.id!==d.id))}} className="p-1 text-slate-400 hover:text-red-600"><Trash2 size={16}/></button>
          </div>
          {d.expiry&&<p className={'text-xs font-semibold '+(daysLeft!==null&&daysLeft<=30?'text-red-600':'text-slate-500')}>ينتهي: {d.expiry}{daysLeft!==null?(daysLeft<0?' (منتهي)':` (باقي ${daysLeft} يوم)`):''}</p>}
          <button onClick={()=>{setActiveDoc(d);setWatermark('');setShareNote('')}} className="inline-flex w-full items-center justify-center gap-1 rounded-2xl bg-[#047857] py-2.5 text-xs font-bold text-white"><Eye size={15}/>فتح / مشاركة بعلامة مائية / طباعة</button>
        </div>
      })}
    </div>}

    {activeDoc&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl bg-white p-5 shadow-xl dark:bg-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-700">
          <div><h3 className="font-bold text-base">{activeDoc.title}</h3><p className="text-xs text-slate-500">{activeDoc.categoryLabel}</p></div>
          <button onClick={()=>setActiveDoc(null)} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700"><X size={18}/></button>
        </div>
        <div className="space-y-3 max-h-[45vh] overflow-y-auto">
          {activeDoc.frontImage&&<img src={activeDoc.frontImage} alt="الوجه" className="w-full rounded-2xl border border-slate-200 dark:border-slate-700"/>}
          {activeDoc.backImage&&<img src={activeDoc.backImage} alt="الظهر" className="w-full rounded-2xl border border-slate-200 dark:border-slate-700"/>}
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">علامة مائية للحماية قبل المشاركة أو الطباعة (اختياري)</label>
          <input type="text" value={watermark} onChange={e=>setWatermark(e.target.value)} placeholder="مثال: للاستخدام في الشهر العقاري فقط" className="w-full rounded-xl border border-slate-300 bg-[#FAF9F6] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"/>
        </div>
        {shareNote&&<p className="text-xs font-semibold text-emerald">{shareNote}</p>}
        <div className="grid grid-cols-2 gap-2">
          <button onClick={()=>handleShareWatermarked(activeDoc)} className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#047857] py-3 text-xs font-bold text-white"><Share2 size={15}/>مشاركة صورة (واتساب)</button>
          <button onClick={()=>openPrintPdfWindow(activeDoc,watermark)} className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-navy py-3 text-xs font-bold text-white dark:bg-slate-700"><Printer size={15}/>طباعة / حفظ PDF</button>
        </div>
      </div>
    </div>}
  </div>
}
