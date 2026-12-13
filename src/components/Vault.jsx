import {proLimitMessage} from '../utils/proCopy'
import ProLimitCard from './ProLimitCard'
import {recoverVaultRestore,restoreVaultBackup,validateVaultBackup,withVaultRestoreLock,VAULT_RESTORE_JOURNAL} from '../utils/vaultRestore'
import { openVaultDatabase, vaultTransaction, VAULT_DOCUMENTS as STORE, VAULT_KEYS as KEYS } from '../utils/vaultStorage'
import { VAULT_KEY_NAMES, getVaultScope, setVaultScope, vaultKey, vaultScopeFor } from '../utils/vaultScope'
import {auth} from '../firebase'
import { dropLegacyCopy, ensureVaultScope, legacyCopyState, markLegacyCopyDocumentOpened, sweepLegacyCopy } from '../utils/vaultMigrate'
import { pushVaultDoc, deleteVaultDoc, pushVaultLock, flushCloudQueue, mergeCloudIntoVault, pullCloudLock, cloudLockState, cloudEnabled, setCloudEnabled, cloudUidFor, planCloudDoc } from '../utils/vaultCloud'
import { markVaultBackup } from '../utils/vaultBackupGuard.js'
import { DEFAULT_DOCUMENT_CORNERS, FULL_DOCUMENT, rotateDocument, scanDocument } from '../utils/documentScan'
import { ENTITLEMENT_DEFAULTS, selectionWithinLimit } from '../utils/entitlements'
import { useModal } from '../utils/useModal'
import { syncBlocked, syncGroup } from '../utils/reminders'
import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import { askConfirm } from '../utils/askConfirm'
import {useSubscription} from '../utils/pro'
import {Lock,Unlock,Plus,Trash2,Share2,Printer,Eye,X,AlertTriangle,Fingerprint,Cloud} from 'lucide-react'
import {ATTEMPTS_KEY,checkKey,createVaultMeta,escapeHtml,legacyPinHash,lockoutRemainingMs,openVault,sealDoc,unsealDoc} from '../utils/vaultCrypto'
import {fitForCloud,FIT_NOTICE,FLUSH_DENIED_NOTICE,cloudRefusalNotice} from '../utils/vaultDocFit'
import DateInput from './ui/DateInput.jsx'
import { arDate } from '../utils/dateFormat'
import { failureText } from '../utils/failureText'

const CATS=[
  'بطاقة الرقم القومي (وجه وظهر)',
  'جواز السفر',
  'رخصة القيادة',
  'رخصة السيارة',
  'شهادة الميلاد',
  'كارنيه التأمين الصحي / النقابة',
  'أوراق أخرى'
]

const dbGetAll=()=>vaultTransaction(STORE,'readonly',s=>s.getAll()).then(r=>(r||[]).sort((a,b)=>b.createdAt-a.createdAt))
const dbPut=item=>vaultTransaction(STORE,'readwrite',s=>{s.put(item)})
const storedBytes=record=>new Blob([JSON.stringify(record)]).size
async function saveManagedDocument(record,{edit,pro,selection,policy}){
  if(localStorage.getItem(vaultKey(VAULT_RESTORE_JOURNAL,getVaultScope())))throw Error('استعادة الخزنة جارية، أعد فتحها بعد اكتمالها.')
  const db=await openVaultDatabase()
  try {
    await new Promise((resolve,reject)=>{
      const transaction=db.transaction(STORE,'readwrite')
      const store=transaction.objectStore(STORE)
      let message=''
      const read=store.getAll()
      read.onsuccess=()=>{
        const rows=read.result
        const existing=rows.some(row=>row.id===record.id)
        const canChange=pro||selectionWithinLimit(rows,selection,policy.freeDocuments).includes(record.id)
        if((edit&&(!existing||!canChange))||(!edit&&(existing||rows.length>=(pro?policy.proDocuments:policy.freeDocuments)))){
          message=pro?'الملف مقفول أو وصلت لحد المستندات في باقتك.':proLimitMessage('document',policy)
          transaction.abort()
          return
        }
        if(storedBytes(record)>policy.documentMiB*1048576||rows.reduce((total,row)=>total+(row.id===record.id?0:storedBytes(row)),storedBytes(record))>policy.vaultMiB*1048576){
          message='حجم المستند أو مساحة الخزنة تجاوزوا الحد.'
          transaction.abort()
          return
        }
        store.put(record)
      }
      transaction.oncomplete=resolve
      transaction.onabort=()=>reject(new Error(message||'تعذر الحفظ على الجهاز.'))
      transaction.onerror=()=>reject(transaction.error||new Error('تعذر الحفظ على الجهاز.'))
    })
  }finally{db.close()}
}
const dbDel=id=>vaultTransaction(STORE,'readwrite',s=>{s.delete(id)})
const keyGet=()=>vaultTransaction(KEYS,'readonly',s=>s.get('bio')).then(r=>r?.key||null).catch(()=>null)
const keyPut=key=>vaultTransaction(KEYS,'readwrite',s=>{s.put({id:'bio',key})})
const keyDel=()=>vaultTransaction(KEYS,'readwrite',s=>{s.delete('bio')}).catch(()=>{})

const readJSON=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch{return d}}

function compressImg(file){
  return new Promise((res,rej)=>{
    const r=new FileReader()
    r.onload=()=>{
      const img=new Image()
      img.onload=()=>{
        const max=1600,scale=Math.min(1,max/Math.max(img.width,img.height))
        const c=document.createElement('canvas')
        c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale))
        c.getContext('2d').drawImage(img,0,0,c.width,c.height)
        res(c.toDataURL('image/jpeg',0.82))
      }
      img.onerror=rej;img.src=r.result
    }
    r.onerror=rej;r.readAsDataURL(file)
  })
}

// The cloud copy has a size ceiling, and a scan that crosses it is squeezed here rather than dropped from
// the copy: the pages are re-encoded at a smaller size and a lower quality until the sealed document fits.
// The document keeps every page and every field; only its resolution changes.
function shrinkPages(list,step){
  return Promise.all((list||[]).map(src=>new Promise(res=>{
    const img=new Image()
    img.onload=()=>{
      const scale=Math.min(1,step.scale)
      const c=document.createElement('canvas')
      c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale))
      c.getContext('2d').drawImage(img,0,0,c.width,c.height)
      res(c.toDataURL('image/jpeg',step.quality))
    }
    img.onerror=()=>res(src)
    img.src=src
  })))
}
async function shrinkDocPages(plain,step){
  const out={...plain}
  if(Array.isArray(plain.images)&&plain.images.length)out.images=await shrinkPages(plain.images,step)
  if(typeof plain.front==='string')out.front=(await shrinkPages([plain.front],step))[0]
  if(typeof plain.back==='string')out.back=(await shrinkPages([plain.back],step))[0]
  return out
}

function printAllPdf(doc){
  // Only embedded images are allowed, and all text is escaped (a title could otherwise inject script).
  const imgs=(doc.images||[doc.front,doc.back]).filter(s=>typeof s==='string'&&s.startsWith('data:image/'))
  const w=window.open('','_blank')
  if(!w)return
  const html=`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"/><title>${escapeHtml(doc.title)}</title>
  <style>body{font-family:Arial,sans-serif;padding:24px;text-align:center}img{max-width:95%;max-height:46vh;margin:10px auto;display:block;border:1px solid #cbd5e1;border-radius:8px}@media print{button{display:none}}</style></head>
  <body><h2>${escapeHtml(doc.title)} (${escapeHtml(doc.cat)})</h2>${doc.expiry?`<p>تاريخ الانتهاء: ${escapeHtml(doc.expiry)}</p>`:''}
  ${imgs.map(s=>`<img src="${escapeHtml(s)}"/>`).join('')}
  <button onclick="window.print()" style="margin-top:16px;padding:10px 24px;font-size:16px">طباعة / حفظ كـ PDF</button></body></html>`
  w.document.write(html);w.document.close()
}


function buildPdfFromJpegs(dataUrls = []) {
  const imgs = []
  for (const src of dataUrls) {
    const b64 = String(src || '').split(',')[1]
    if (!b64) continue
    const bin = atob(b64)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    if(bytes[0]!==0xFF||bytes[1]!==0xD8)throw new Error('Invalid JPEG image')
    let w = 0, h = 0
    for (let i = 0; i < bytes.length - 9; i++) {
      if (bytes[i] === 0xFF && (bytes[i + 1] === 0xC0 || bytes[i + 1] === 0xC2)) {
        h = (bytes[i + 5] << 8) | bytes[i + 6]
        w = (bytes[i + 7] << 8) | bytes[i + 8]
        break
      }
    }
    if(!w||!h)throw new Error('Invalid image dimensions')
    imgs.push({ bytes, w, h })
  }
  if (!imgs.length) return null
  const enc = new TextEncoder()
  const chunks = []
  const offsets = []
  let len = 0
  const pushStr = s => { const u = enc.encode(s); chunks.push(u); len += u.length }
  const pushBytes = u => { chunks.push(u); len += u.length }
  pushStr('%PDF-1.4\n')
  const pageIds = []
  let objId = 3
  const imgObjs = imgs.map((im, idx) => {
    const imgId = objId++, cntId = objId++, pgId = objId++
    pageIds.push(pgId)
    return { ...im, imgId, cntId, pgId, name: `Im${idx + 1}` }
  })
  const writeObj = (id, bodyFn) => {
    offsets[id] = len
    pushStr(`${id} 0 obj\n`)
    bodyFn()
    pushStr('\nendobj\n')
  }
  writeObj(1, () => pushStr('<< /Type /Catalog /Pages 2 0 R >>'))
  writeObj(2, () => pushStr(`<< /Type /Pages /Kids [${pageIds.map(p => `${p} 0 R`).join(' ')}] /Count ${pageIds.length} >>`))
  for (const im of imgObjs) {
    const pw = 595, ph = 842
    const scale = Math.min((pw - 40) / im.w, (ph - 40) / im.h)
    const dw = Math.round(im.w * scale), dh = Math.round(im.h * scale)
    const dx = Math.round((pw - dw) / 2), dy = Math.round((ph - dh) / 2)
    writeObj(im.imgId, () => {
      pushStr(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`)
      pushBytes(im.bytes)
      pushStr('\nendstream')
    })
    const streamStr = `q ${dw} 0 0 ${dh} ${dx} ${dy} cm /${im.name} Do Q`
    writeObj(im.cntId, () => pushStr(`<< /Length ${streamStr.length} >>\nstream\n${streamStr}\nendstream`))
    writeObj(im.pgId, () => pushStr(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /${im.name} ${im.imgId} 0 R >> >> /Contents ${im.cntId} 0 R >>`))
  }
  const xrefPos = len
  pushStr(`xref\n0 ${objId}\n0000000000 65535 f \n`)
  for (let i = 1; i < objId; i++) pushStr(`${String(offsets[i] || 0).padStart(10, '0')} 00000 n \n`)
  pushStr(`trailer\n<< /Size ${objId} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`)
  const out = new Uint8Array(len)
  let p = 0
  for (const c of chunks) { out.set(c, p); p += c.length }
  return out
}

function uint8ToBase64(u8) {
  let bin = ''
  for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i])
  return btoa(bin)
}

export default function Vault({policy=ENTITLEMENT_DEFAULTS,remoteCfg={},lang='ar'}){
  const {isPro,loading}=useSubscription()
  // Which account's vault this screen opens. It is taken from the signed-in user directly rather than
  // from the shared scope alone: this screen can be the first one rendered, and while the session is
  // still being restored the shared scope still says «guest». Reading, and worse claiming, the guest
  // store in that moment is how a signed-in person's vault comes up empty.
  const scope=vaultScopeFor(auth.currentUser?.uid)
  const [scopeReady,setScopeReady]=useState(()=>!auth?.authStateReady)
  useEffect(()=>{
    let live=true
    const settle=()=>{if(!live)return;setVaultScope(vaultScopeFor(auth.currentUser?.uid));setScopeReady(true)}
    if(auth?.authStateReady)auth.authStateReady().then(settle).catch(settle)
    else settle()
    return()=>{live=false}
  },[])
  const VK={meta:vaultKey(VAULT_KEY_NAMES.meta,scope),pin:vaultKey(VAULT_KEY_NAMES.legacyPin,scope),bio:vaultKey(VAULT_KEY_NAMES.bio,scope),intro:vaultKey(VAULT_KEY_NAMES.intro,scope),active:vaultKey(VAULT_KEY_NAMES.active,scope),journal:vaultKey(VAULT_KEY_NAMES.restoreJournal,scope),backupAt:vaultKey(VAULT_KEY_NAMES.backupAt,scope)}
  const [freeDocs,setFreeDocs]=useState(()=>readJSON(VK.active,[]))
  const [meta,setMeta]=useState(()=>readJSON(VK.meta,null))
  const [legacyHash,setLegacyHash]=useState(()=>{try{return localStorage.getItem(VK.pin)||''}catch{return ''}})
  const hasPin=!!meta||!!legacyHash
  const [bioId,setBioId]=useState(()=>{try{return localStorage.getItem(VK.bio)||''}catch{return ''}})
  const [introDone,setIntroDone]=useState(()=>{try{return !!localStorage.getItem(VK.intro)||!!localStorage.getItem(VK.meta)||!!localStorage.getItem(VK.pin)}catch{return true}})
  const [key,setKey]=useState(null)
  const [unlocked,setUnlocked]=useState(()=>!readJSON(VK.meta,null)&&!(()=>{try{return localStorage.getItem(VK.pin)}catch{return ''}})())
  const [pinIn,setPinIn]=useState(''),[pinSet,setPinSet]=useState(''),[err,setErr]=useState('')
  const [overwriteOpen,setOverwriteOpen]=useState(false)
  const startOver=useRef(false)
  const [busy,setBusy]=useState(false)
  const [restoreReady,setRestoreReady]=useState(false)
  const [restoreFile,setRestoreFile]=useState(null)
  const [restorePin,setRestorePin]=useState('')
  const [restoreBusy,setRestoreBusy]=useState(false)
  const restoreLock=useRef(false)
  const fallbackBusy=useRef(false)
  const sessionEpoch=useRef(0)
  useEffect(()=>{
    let live=true;
    // Switching accounts must not leave the previous account's decrypted documents on screen.
    setKey(null);setDocs([]);setRestoreReady(false)
    // Nothing is claimed, migrated or swept until the session is settled and this screen knows whose
    // vault it is looking at.
    if(!scopeReady)return
    // An older vault on this device (device-wide, or a guest vault) moves to this account once, before
    // the screen reads a single key, so a user who updated the app still finds their documents.
    ensureVaultScope(scope).catch(()=>{}).then(()=>{
      if(!live)return {recovered:false}
      return localStorage.getItem(VK.journal)?withVaultRestoreLock(()=>recoverVaultRestore()):Promise.resolve({recovered:false})
    }).then(()=>{
      // The copy of an older vault is retired only after a week and three opened documents, not before.
      sweepLegacyCopy(scope).catch(()=>{}).then(()=>{if(live)setKeptCopy(legacyCopyState(scope))})
      if(!live)return
      const current=readJSON(VK.meta,null)
      setMeta(current);setLegacyHash(localStorage.getItem(VK.pin)||'');setBioId(localStorage.getItem(VK.bio)||'')
      setUnlocked(!current&&!localStorage.getItem(VK.pin));setRestoreReady(true)
      setFreeDocs(readJSON(VK.active,[]));setIntroDone(!!localStorage.getItem(VK.intro)||!!localStorage.getItem(VK.meta)||!!localStorage.getItem(VK.pin));setCloudOn(cloudEnabled(scope));setCloudConflicts(0);setImportedLock(false)
    }).catch(()=>{if(live){setErr(navigator.locks?.request?'تعذرت تسوية استعادة الخزنة. ملفاتك لم تُحذف. أعد فتح الصفحة، واحتفظ بنسختك الاحتياطية.':'فيه استعادة سابقة محتاجة تسوية. المتصفح ده لا يدعم Web Locks؛ افتح نفس الخزنة في متصفحها أو تطبيقها الداعم بعد تحديثه. لا تمسح بياناته، واحتفظ بنسختك. التعديل متوقف لحماية الملفات.');setRestoreReady(false)}})
    return()=>{live=false}
  },[scope,scopeReady])
  const importBackup=async()=>{
    if(restoreLock.current||!restoreFile||loading||saving||busy)return
    const epoch=sessionEpoch.current,expected=identity
    const assertImportSession=()=>{if(epoch!==sessionEpoch.current||currentIdentity()!==expected)throw Error('حالة الخزنة اتغيرت أثناء تجهيز النسخة. أعد فتحها قبل الاستيراد.')}
    restoreLock.current=true;setRestoreBusy(true);setErr('')
    try{
      if(restoreFile.size>policy.vaultMiB*1048576)throw Error('حجم النسخة أكبر من حد الخزنة في باقتك.')
      const text=await restoreFile.text();assertImportSession()
      const raw=JSON.parse(text)
      let backup=await validateVaultBackup(raw,{policy,isPro,fileBytes:restoreFile.size,pin:restorePin});assertImportSession()
      if(backup.meta){backup={...backup,docs:await Promise.all(backup.docs.map(row=>sealDoc(backup.key,row)))}}
      assertImportSession()
      if(!backup.meta&&legacyHash)throw Error('افتح القفل القديم أولاً قبل استيراد نسخة غير مشفرة.')
      if(!backup.meta&&meta){
        if(!key)throw Error('افتح قفل الخزنة الحالي قبل استيراد نسخة غير مشفرة.')
        backup={meta,key,docs:await Promise.all(backup.docs.map(row=>sealDoc(key,row)))}
      }
      assertImportSession()
      if(backup.docs.some(row=>storedBytes(row)>policy.documentMiB*1048576)||backup.docs.reduce((n,row)=>n+storedBytes(row),0)>policy.vaultMiB*1048576)throw Error('حجم المستندات بعد التشفير تجاوز حد الخزنة.')
      assertImportSession()
      if(!lockSupported)throw Error('استيراد النسخ يحتاج متصفحًا أحدث يدعم Web Locks. ملفاتك الحالية والقفل متاحين بدون استيراد.')
      await runVaultOperation(()=>restoreVaultBackup(backup,{assertCurrent:assertImportSession}))
      const restoredDocs=backup.meta?await Promise.all(backup.docs.map(row=>unsealDoc(backup.key,row))):backup.docs
      if(epoch!==sessionEpoch.current||JSON.stringify(readJSON(VK.meta,null))!==JSON.stringify(backup.meta))throw Error('حالة الخزنة اتغيرت. أعد فتح الصفحة للتحقق من النسخة المحفوظة.')
      setMeta(backup.meta);setLegacyHash('');setBioId('');setFreeDocs([]);setKey(backup.key);setUnlocked(true)
      setDocs(restoredDocs)
      setRestoreFile(null);setRestorePin('');setAdding(false);setEditDoc(null)
      setErr(en?'Backup restored on this device.':'تم استيراد كل مستندات النسخة على الجهاز.')
    }catch(error){setErr(failureText(error, 'ar', 'تعذر استيراد النسخة. احتفظ بالملف وأعد فتح الخزنة قبل المحاولة من جديد.'));if(localStorage.getItem(VK.journal))setRestoreReady(false)}
    finally{restoreLock.current=false;setRestoreBusy(false)}
  }

  const en=lang==='en'
  const [docs,setDocs]=useState([])
  const [adding,setAdding]=useState(false)
  const [catFilter,setCatFilter]=useState('')
  const [editDoc,setEditDoc]=useState(null)
  const [cat,setCat]=useState(CATS[0]),[title,setTitle]=useState(''),[expiry,setExpiry]=useState('')
  const [imgs,setImgs]=useState([])
  const [cropSrc,setCropSrc]=useState(null)
  const [corners,setCorners]=useState(DEFAULT_DOCUMENT_CORNERS)
  const [cropRotation,setCropRotation]=useState(0)
  const [cropEnhance,setCropEnhance]=useState(false)
  const [cropBusy,setCropBusy]=useState(false)
  const scanBusy=useRef(false)
  const cropQueue=useRef([])
  const [scanError,setScanError]=useState('')
  const [cropPreview,setCropPreview]=useState('')
  const skipScan=()=>{if(scanBusy.current)return;cropQueue.current=[];setCropSrc(null);setCropPreview('')}
  useEffect(()=>{
    if(!cropSrc)return
    let active=true
    setCropPreview('')
    rotateDocument(cropSrc,cropRotation).then(canvas=>{if(active)setCropPreview(canvas.toDataURL('image/jpeg',0.78))}).catch(()=>{if(active)setScanError('الصورة ما اتحمّلتش للمعاينة.')})
    return()=>{active=false}
  },[cropSrc,cropRotation])
  const [saving,setSaving]=useState(false)

  const [keptCopy,setKeptCopy]=useState(null)
  const [cloudOn,setCloudOn]=useState(()=>cloudEnabled(scope))
  const [cloudConflicts,setCloudConflicts]=useState(0)
  const [staleDocs,setStaleDocs]=useState(false)
  const [cloudNotice,setCloudNotice]=useState('')
  const [importedLock,setImportedLock]=useState(false)
  const [cloudBusy,setCloudBusy]=useState(false)
  const [view,setView]=useState(null)
  const viewPanelRef=useModal(!!view,()=>setView(null))
  // Opening a document from the new vault is one of the two signals that retires the older copy.
  useEffect(()=>{if(view?.id)markLegacyCopyDocumentOpened(scope,view.id)},[view?.id,scope])
  const cropPanelRef=useModal(!!cropSrc,skipScan)

  const identity = JSON.stringify([meta,legacyHash,bioId])
  const currentIdentity = () => JSON.stringify([readJSON(VK.meta,null),localStorage.getItem(VK.pin)||'',localStorage.getItem(VK.bio)||''])
  const lockSupported=!!navigator.locks?.request
  const assertVaultIdentity=()=>{if(localStorage.getItem(VK.journal)||currentIdentity()!==identity)throw Error('قفل الخزنة اتغير. أعد فتح الصفحة قبل استخدام الملفات.')}
  const runVaultOperation = async (operation) => {
    const expected=identity,epoch=sessionEpoch.current
    const execute=async()=>{
      if(localStorage.getItem(VK.journal)||currentIdentity()!==expected||epoch!==sessionEpoch.current)throw Error('قفل الخزنة اتغير في صفحة تانية. أعد فتح الخزنة قبل أي تعديل.')
      return operation()
    }
    if(lockSupported)return withVaultRestoreLock(execute)
    if(fallbackBusy.current)throw Error('فيه عملية خزنة شغالة. استنى اكتمالها وحاول تاني.')
    fallbackBusy.current=true
    try{return await execute()}finally{fallbackBusy.current=false}
  }
  useEffect(()=>{
    const changed=event=>{
      if(![VK.meta,VK.pin,VK.bio,VK.journal].includes(event.key))return
      sessionEpoch.current++;setKey(null);setDocs([]);setUnlocked(false);setRestoreReady(false)
      setErr('حالة قفل الخزنة اتغيرت في صفحة تانية. أعد فتح الصفحة قبل استخدام الملفات.')
    }
    window.addEventListener('storage',changed)
    return()=>window.removeEventListener('storage',changed)
  },[])
  const loadDocs=k=>runVaultOperation(()=>loadDocsBody(k))
  // A reload that lands while another vault operation is running is refused by the busy guard. Dropping
  // that refusal leaves the list showing the vault as it was before a merge that had just added documents:
  // the person sees a sync that worked and none of its result. So it is retried, three attempts and two
  // seconds at most, and when even that fails the screen says the list may be out of date and offers the
  // refresh, instead of a quiet lie.
  const reloadDocsWhenFree=async k=>{
    const started=Date.now()
    for(let attempt=0;attempt<3;attempt+=1){
      try{await loadDocs(k);setStaleDocs(false);return true}
      catch{
        if(Date.now()-started>2000)break
        await new Promise(resolve=>setTimeout(resolve,250))
      }
    }
    setStaleDocs(true);return false
  }
  // Loads all docs; with a key, decrypts them and seals any still-plain ones (migration).
  const loadDocsBody=async (k,migrate=true)=>{
    const epoch=sessionEpoch.current
    const raw=await dbGetAll()
    if(!k){assertVaultIdentity();if(epoch===sessionEpoch.current)setDocs(raw.filter(d=>!d.enc));return}
    const out=[]
    for(const d of raw){
      try{
        if(!d.enc&&migrate){const sealed=await sealDoc(k,d);assertVaultIdentity();if(epoch!==sessionEpoch.current)throw Error();await dbPut(sealed)}
        out.push(await unsealDoc(k,d))
      }catch{}
    }
    assertVaultIdentity();if(epoch!==sessionEpoch.current)return;setDocs(out)
  }
  useEffect(()=>{if(restoreReady&&unlocked)loadDocs(key).catch(error=>setErr(failureText(error, 'ar', 'تعذر قراءة الخزنة.')))},[unlocked,key,restoreReady])
  // A document with an expiry and no reminder is the same silent gap as a refused permission: the person is
  // never told the alert will not come. This state carries that answer to the card.
  const [remBlocked,setRemBlocked]=useState(false)
  useEffect(()=>{
    if(!docs.length){setRemBlocked(false);return}
    const daysArr=Array.isArray(remoteCfg?.vaultAlertDays)&&remoteCfg.vaultAlertDays.length?remoteCfg.vaultAlertDays:[30,15,1,0]
    const items=[]
    const now=Date.now()
    docs.forEach(d=>{
      if(!d.expiry)return
      const exp=new Date(d.expiry+'T09:00:00')
      if(isNaN(exp.getTime()))return
      daysArr.forEach(off=>{
        const at=new Date(exp.getTime()-Number(off)*86400000)
        if(at.getTime()<=now+2000)return
        const msg=off===0?`انتهت صلاحية «${d.title}» اليوم!`:off===1?`مستند «${d.title}» هينتهي بكرة (${arDate(d.expiry)})`:`تذكير: «${d.title}» هينتهي خلال ${off} يوم (${arDate(d.expiry)})`
        const svcMap={'بطاقة الرقم القومي (وجه وظهر)':'id-card','جواز السفر':'passport','رخصة القيادة':'driving','رخصة السيارة':'car-license-renewal','شهادة الميلاد':'birth-cert'}
        const serviceId=svcMap[d.cat]||''
        items.push({key:`v_${d.id}_${off}`,at,title:'تذكير مستندات الخزنة',body:msg,serviceId,extra:{targetTab:serviceId?'services':'vault',serviceId}})
      })
    })
    if(!items.length){setRemBlocked(false);return}
    syncGroup('vault',items).then(()=>{const b=syncBlocked('vault');setRemBlocked(b==='denied'||b==='prompt')}).catch(()=>setRemBlocked(true))
  },[docs,remoteCfg?.vaultAlertDays])

  const finishUnlock=k=>{setKey(k);setUnlocked(true);setPinIn('');setErr('');try{localStorage.removeItem(ATTEMPTS_KEY)}catch{}}
  const lock=()=>{sessionEpoch.current++;setKey(null);setDocs([]);setView(null);setUnlocked(false)}

  const unlockPinBody=async()=>{
    const epoch=sessionEpoch.current
    if(localStorage.getItem(VK.journal))return
    if(busy||!pinIn.trim())return
    setErr('')
    const st=readJSON(ATTEMPTS_KEY,{fails:0,lastFail:0})
    const wait=lockoutRemainingMs(st)
    if(wait>0){setErr(`محاولات خاطئة كتير. استنى ${Math.ceil(wait/1000)} ثانية وجرّب تاني.`);return}
    setBusy(true)
    try{
      let k=null,upgraded=false
      if(meta)k=await openVault(pinIn.trim(),meta)
      else if(legacyHash&&(await legacyPinHash(pinIn))===legacyHash){
        // One-time upgrade from the old unencrypted vault: derive a real key and encrypt every document.
        const {key:nk,meta:nm}=await createVaultMeta(pinIn.trim())
        assertVaultIdentity();if(epoch!==sessionEpoch.current)return;localStorage.setItem(VK.meta,JSON.stringify(nm));localStorage.removeItem(VK.pin)
        void pushVaultLock({uid:cloudUidFor(scope),meta:nm,scope})
        setMeta(nm);setLegacyHash('');k=nk;upgraded=true
      }
      if(!upgraded)assertVaultIdentity()
      if(epoch!==sessionEpoch.current)return
      if(k){finishUnlock(k);void flushCloudQueue({uid:cloudUidFor(scope),scope}).then(r=>{if(r?.reason==='denied')setCloudNotice(FLUSH_DENIED_NOTICE);else if(r?.reason==='not-signed-in'&&r.left>0)setCloudNotice(cloudRefusalNotice('not-signed-in'))}).then(r=>{if(r?.reason==='denied')setCloudNotice(FLUSH_DENIED_NOTICE);else if(r?.reason==='not-signed-in'&&r.left>0)setCloudNotice(cloudRefusalNotice('not-signed-in'))});void mergeCloudIntoVault({uid:cloudUidFor(scope),scope}).then(r=>{if(r?.deleted)setCloudNotice(`${r.deleted} مستند اتمسح من جهاز تاني، واتشال من هنا كمان`);else if(r?.restored)setCloudNotice('مستند كان اتمسح على جهاز تاني ورجع، لأنه اتعدّل بعد المسح');if(!r?.ok){if(r?.reason==='denied')setErr(en?'The server refused the cloud copy for this account. Your documents on this phone are untouched.':'السيرفر رفض النسخة السحابية للحساب ده. مستنداتك على التليفون زي ما هي.');return}if(r.conflicts)setCloudConflicts(r.conflicts);if(r.added||r.replaced)void reloadDocsWhenFree(k)})}
      else{
        localStorage.setItem(ATTEMPTS_KEY,JSON.stringify({fails:Number(st.fails||0)+1,lastFail:Date.now()}))
        setErr('الرقم السري غير صحيح')
      }
    }finally{setBusy(false)}
  }

  const saveNewPinBody=async()=>{
    const epoch=sessionEpoch.current
    if(localStorage.getItem(VK.journal)||restoreLock.current)return
    const pin=pinSet.trim()
    if(!/^\d{6,}$/.test(pin)){setErr('اختر رقم سري من 6 أرقام على الأقل');return}
    setBusy(true)
    try{
      // A phone with no vault of its own is not automatically a new vault: the account may already have
      // one, and a lock written over it leaves every document already there unopenable by any PIN, because
      // the salt that derived their key is gone. So the account is asked first, and it is asked even when
      // this phone's cloud flag is off — a reinstall clears that flag, not the account. Nothing replaces a
      // lock silently, and the only way past this is the explicit start-over button below.
      if(!startOver.current){
        const state=await cloudLockState({uid:cloudUidFor(scope)})
        if(state.ok&&state.exists){
          setOverwriteOpen(true)
          setErr(en?'This account already has a vault. Restore its lock and open it with the PIN you used before — a new lock here would leave those documents locked for good.':'الحساب ده فيه خزنة بالفعل. استعيد قفلها وافتحها بالرقم السري اللي استخدمته قبل كده — القفل الجديد هنا هيسيب المستندات دي مقفولة للأبد.')
          return
        }
        if(!state.ok){
          setOverwriteOpen(true)
          setErr(en?'Could not check this account for an existing vault. Try again in a moment, or start a new lock only if this really is the first one.':'ما قدرتش أتأكد إذا كان فيه خزنة على حسابك. جرّب تاني بعد لحظة، أو ابدأ قفل جديد لو دي أول مرة بجد.')
          return
        }
      }
      const {key:k,meta:m}=await createVaultMeta(pin)
      assertVaultIdentity();if(epoch!==sessionEpoch.current)return;localStorage.setItem(VK.meta,JSON.stringify(m));localStorage.removeItem(VK.pin)
      void pushVaultLock({uid:cloudUidFor(scope),meta:m,scope})
      setMeta(m);setLegacyHash('');setKey(k);setPinSet('');setErr('تم تفعيل القفل. المستندات القديمة هتتشفّر على الجهاز.')
    }catch{setErr('تعذر تفعيل القفل')}
    finally{setBusy(false);startOver.current=false}
  }

  // The only way past the check above, and it says what it costs before it does it. The old documents stay
  // on the account under the lock they were saved with: no PIN opens them again, so this is not a reset.
  const startOverAnyway=async()=>{
    const yes=await askConfirm({danger:true,confirmText:en?'Start a new lock':'ابدأ قفل جديد',message:en?'The documents already saved in this account stay encrypted under the lock they were saved with. No PIN will open them again, and support cannot recover them. Start a new lock anyway?':'المستندات المحفوظة في حسابك هتفضل مشفّرة بالقفل اللي اتخزنت بيه. مفيش رقم سري هيفتحها تاني، والدعم ما يقدرش يسترجعها. تعمل قفل جديد رغم كده؟'})
    if(!yes)return
    startOver.current=true
    setOverwriteOpen(false)
    setErr('')
    await saveNewPinBody()
  }

  // Turning the lock off decrypts the documents back to plain storage (only possible while unlocked).
  const removePinBody=async()=>{
    if(localStorage.getItem(VK.journal)||restoreLock.current)return
    if(!key&&meta){setErr(en?'Unlock Vault first':'افتح الخزنة الأول');return}
    if(!(await askConfirm({message:en?'Remove lock? This will decrypt your documents on this device. Are you sure?':'إلغاء القفل هيفك تشفير مستنداتك على الجهاز. متأكد؟',confirmText:en?'Remove lock':'إلغاء القفل',danger:true})))return
    setBusy(true)
    try{
      for(const d of await dbGetAll())if(d.enc){const plain=await unsealDoc(key,d);assertVaultIdentity();await dbPut(plain)}
      assertVaultIdentity()
      localStorage.removeItem(VK.meta);localStorage.removeItem(VK.pin);localStorage.removeItem(VK.bio)
      await keyDel()
      setMeta(null);setLegacyHash('');setBioId('');setKey(null);setErr('')
    }catch{setErr(en?'Failed to remove lock':'تعذر إلغاء القفل')}
    finally{setBusy(false)}
  }

  const registerBioBody=async()=>{
    const epoch=sessionEpoch.current
    if(!key){setErr(en?'Unlock Vault with PIN first':'افتح الخزنة بالرقم السري الأول');return}
    try{
      if(window.Capacitor?.isNativePlatform?.()){
        const {BiometricAuth}=await import('@aparajita/capacitor-biometric-auth')
        const info=await BiometricAuth.checkBiometry()
        if(!info.isAvailable){setErr('بصمة الجهاز غير مفعلة في إعدادات الهاتف');return}
        await BiometricAuth.authenticate({reason:'تفعيل بصمة الأمان لخزنة رفيق',allowDeviceCredential:true})
        assertVaultIdentity();if(epoch!==sessionEpoch.current)throw Error();await keyPut(key)
        if(epoch!==sessionEpoch.current){await keyDel();return}
        assertVaultIdentity();localStorage.setItem(VK.bio,'native');setBioId('native');setErr('تم ربط بصمة الهاتف بنجاح')
        return
      }
      if(!window.PublicKeyCredential){setErr('البصمة متاحة داخل تطبيق الأندرويد أو المتصفحات الداعمة فقط');return}
      const cred=await navigator.credentials.create({publicKey:{
        challenge:crypto.getRandomValues(new Uint8Array(16)),
        rp:{name:'رفيق'},
        user:{id:crypto.getRandomValues(new Uint8Array(16)),name:'vault',displayName:'خزنة رفيق'},
        pubKeyCredParams:[{type:'public-key',alg:-7}],
        authenticatorSelection:{userVerification:'required'},timeout:30000
      }})
      // The key is stored non-extractable on this device; biometric success releases it.
      assertVaultIdentity();if(epoch!==sessionEpoch.current)throw Error();await keyPut(key)
      if(epoch!==sessionEpoch.current){await keyDel();return}
      assertVaultIdentity();const id=btoa(String.fromCharCode(...new Uint8Array(cred.rawId)))
      localStorage.setItem(VK.bio,id);setBioId(id);setErr('تم ربط بصمة الجهاز بنجاح')
    }catch{setErr(en?'Failed to enable biometrics':'لم يتم تفعيل البصمة')}
  }

  const unlockBioBody=async()=>{
    const epoch=sessionEpoch.current
    try{
      if(bioId==='native'||window.Capacitor?.isNativePlatform?.()){
        const {BiometricAuth}=await import('@aparajita/capacitor-biometric-auth')
        await BiometricAuth.authenticate({reason:'فتح خزنة مستندات رفيق',allowDeviceCredential:true})
      }else{
        const raw=Uint8Array.from(atob(bioId),c=>c.charCodeAt(0))
        await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(16)),allowCredentials:[{id:raw,type:'public-key'}],userVerification:'required',timeout:30000}})
      }
      assertVaultIdentity();if(epoch!==sessionEpoch.current)throw Error();const k=await keyGet()
      if(k&&meta&&(await checkKey(k,meta))){assertVaultIdentity();if(epoch!==sessionEpoch.current)return;finishUnlock(k)}
      else setErr('البصمة محتاجة إعادة تفعيل. افتح بالرقم السري.')
    }catch{setErr('فشل التحقق بالبصمة، استخدم الرقم السري')}
  }

  const openNextPage=()=>{
    setCorners(DEFAULT_DOCUMENT_CORNERS)
    setCropRotation(0)
    setCropEnhance(false)
    setScanError('')
    setCropSrc(cropQueue.current.shift()||null)
  }
  const addImageFiles=async fileList=>{
    const files=[...(fileList||[])]
    if(!files.length||scanBusy.current||cropSrc)return
    if(files.length+imgs.length>24||files.some(file=>file.size>12*1048576||!/^image\/(jpeg|png|webp|gif|bmp|avif)$/.test(file.type))){
      setErr(en?'Select up to 24 image pages, each below 12 MB.':'اختار لحد 24 صفحة صور، كل صورة أقل من 12 ميجابايت.')
      return
    }
    scanBusy.current=true
    setCropBusy(true)
    try{
      const pages=[]
      for(const file of files)pages.push(await compressImg(file))
      cropQueue.current=pages
      openNextPage()
    }catch{setErr(en?'Could not read the selected photos.':'الصور المختارة ما اتقرتش.')}
    finally{scanBusy.current=false;setCropBusy(false)}
  }
  const applyCrop=async(keepFull=false)=>{
    if(!cropSrc||scanBusy.current)return
    scanBusy.current=true
    setCropBusy(true)
    setScanError('')
    try {
      const canvas=await rotateDocument(cropSrc,cropRotation)
      const result=scanDocument(canvas,keepFull?FULL_DOCUMENT:corners,cropEnhance)
      setImgs(prev=>[...prev,result]);openNextPage()
    }catch{setScanError(en?'Check the four corners so the edges do not cross.':'اضبط الزوايا الأربع بحيث الحواف ما تتقاطعش.')}
    finally{scanBusy.current=false;setCropBusy(false)}
  }
  const exportPdfDoc=async(doc,mode='share')=>{
    try{
      const list=doc.images||[doc.front,doc.back].filter(Boolean)
      const normalized=await Promise.all(list.map(src=>new Promise((resolve,reject)=>{
        if(!String(src).startsWith('data:image/')){reject(new Error('Invalid image'));return}
        const image=new Image();image.onload=()=>{
          const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight
          const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0)
          resolve(canvas.toDataURL('image/jpeg',0.9))
        };image.onerror=reject;image.src=src
      })))
      const pdfBytes=buildPdfFromJpegs(normalized)
      if(!pdfBytes){setErr('تعذر إنشاء ملف PDF');return}
      const fname=`rafeeq-${doc.id}.pdf`
      const cap=typeof window!=='undefined'?window.Capacitor:null
      if(cap?.isNativePlatform?.()&&cap?.Plugins?.RafeeqSystem){
        const sys=cap.Plugins.RafeeqSystem
        const b64=uint8ToBase64(pdfBytes)
        if(mode==='download'&&sys.saveFile){
          try{const saved=await sys.saveFile({filename:fname,base64:b64,mimeType:'application/pdf'});setErr(saved?.location==='app'?'تم حفظ PDF في ملفات التطبيق ✓':'تم حفظ ملف PDF في التنزيلات ✓');return}catch{setErr(en?'Save failed. Try Share PDF to save it where you choose.':'تعذر الحفظ. جرّب مشاركة PDF لحفظه في المكان الذي تختاره.');return}
        }
        if(sys.shareFile){
          await sys.shareFile({filename:fname,base64:b64,mimeType:'application/pdf',title:doc.title||'مستند رفيق'})
          return
        }
      }
      const blob=new Blob([pdfBytes],{type:'application/pdf'})
      if(mode==='share'&&navigator.canShare){
        const file=new File([blob],fname,{type:'application/pdf'})
        if(navigator.canShare({files:[file]})){await navigator.share({files:[file],title:doc.title});return}
      }
      const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=fname;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
    }catch{setErr('تعذر تصدير PDF')}
  }

  const saveDocBody=async()=>{
    const epoch=sessionEpoch.current
    if(restoreLock.current)return
    if(saving||cropBusy)return
    if(!key){setErr(en?'Set a vault PIN before saving new scans.':'عيّن رقم سري للخزنة عشان الصور تتحفظ مشفّرة.');return}
    if(!imgs.length){setErr('أضف صورة واحدة على الأقل');return}
    if(cat==='أوراق أخرى'&&!title.trim()){setErr('اكتب اسم المستند (إجباري عند اختيار أوراق أخرى)');return}
    setSaving(true);setErr('')
    try{
      const item={id:editDoc?.id||'v_'+crypto.randomUUID(),cat,title:title.trim()||cat,expiry,images:imgs,createdAt:editDoc?.createdAt||Date.now()}
      const fit=await fitForCloud({row:item,seal:plain=>sealDoc(key,plain),reencode:shrinkDocPages})
      const saved=fit.row||item
      const raw={...(fit.sealed||await sealDoc(key,saved)),updatedAt:new Date().toISOString()}
      assertVaultIdentity();if(epoch!==sessionEpoch.current)throw Error();await saveManagedDocument(raw,{edit:!!editDoc,pro:isPro,selection:freeDocs,policy})
      if(epoch!==sessionEpoch.current)return
      setCloudNotice(fit.ok?(fit.shrunk?FIT_NOTICE:''):cloudRefusalNotice(fit.reason))
      if(fit.ok)void pushVaultDoc({uid:cloudUidFor(scope),row:raw,scope}).then(r=>{if(r?.reason==='conflict')setCloudConflicts(n=>n+1);else if(r&&r.ok===false){const line=cloudRefusalNotice(r.reason);if(line)setCloudNotice(line)}})
      assertVaultIdentity();setDocs(old=>editDoc?old.map(row=>row.id===saved.id?saved:row):[saved,...old])
      setAdding(false);setEditDoc(null);setTitle('');setExpiry('');setImgs([])
    }catch(error){setErr(failureText(error, 'ar', 'تعذر الحفظ على الجهاز.'))}
    finally{setSaving(false)}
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

  const guarded = operation => async () => {
    if(restoreLock.current)return
    try { await runVaultOperation(operation) } catch(error){setErr(failureText(error, 'ar', 'تعذر تنفيذ العملية بأمان. أعد فتح الخزنة.'))} 
  }
  const unlockPin=guarded(unlockPinBody),saveNewPin=guarded(saveNewPinBody),removePin=guarded(removePinBody),registerBio=guarded(registerBioBody),unlockBio=guarded(unlockBioBody),saveDoc=guarded(saveDocBody)
  const deleteDoc=id=>runVaultOperation(()=>dbDel(id)).then(()=>{setDocs(rows=>rows.filter(row=>row.id!==id));void deleteVaultDoc({uid:cloudUidFor(scope),id,deletedAt:new Date().toISOString(),scope}).then(r=>{if(r&&r.ok===false){const line=cloudRefusalNotice(r.reason);if(line)setCloudNotice(line)}})}).catch(error=>setErr(failureText(error, 'ar', 'تعذر الحذف.')))

  // The cloud copy is opt-in, and the switch says what it costs before it is turned on: the PIN is the
  // only key, so losing it loses the cloud copy too. Turning it on uploads what is already in the vault
  // and the lock, so a new phone can derive the same key from the same PIN.
  const enableCloudCopy=guarded(async()=>{
    if(!cloudUidFor(scope)){setErr(en?'Sign in first so the copy belongs to your account.':'سجّل دخول الأول عشان النسخة تبقى على حسابك.');return}
    const ok=window.confirm(en?'The encrypted copy in the cloud opens with your vault PIN only. If you forget the PIN, that copy is lost forever and nobody can recover it. Turn it on?':'النسخة المشفّرة على السحابة بتتفتح بالرقم السري بتاعك بس. لو نسيته، النسخة بتضيع للأبد ومحدش يقدر يرجعها. تحب تكمّل؟')
    if(!ok)return
    setCloudBusy(true)
    try{
      setCloudEnabled(scope,true);setCloudOn(true)
      let clashes=0,left=0,squeezed=0,refused=0
      for(const row of await dbGetAll()){
        let use=row
        // A document saved before this ceiling existed can be over it. It is squeezed here, once, so a copy
        // that never uploaded gets its chance; one that still does not fit is counted, and the screen says
        // so instead of passing it over in silence.
        if(planCloudDoc(row).reason==='too-large'&&key){
          const fit=await fitForCloud({row:await unsealDoc(key,row),seal:plain=>sealDoc(key,plain),reencode:shrinkDocPages})
          if(fit.ok&&fit.sealed){
            use=typeof row.updatedAt==='string'?{...fit.sealed,updatedAt:row.updatedAt}:fit.sealed
            await dbPut(use);squeezed+=1
          }
        }
        const r=await pushVaultDoc({uid:cloudUidFor(scope),row:use,scope})
        if(r?.reason==='conflict')clashes+=1
        else if(r?.reason==='denied')refused+=1
        else if(r&&r.ok===false&&r.reason==='too-large')left+=1
      }
      if(clashes)setCloudConflicts(n=>n+clashes)
      if(left)setCloudNotice(`${left} مستند أكبر من النسخة السحابية — محفوظين على التليفون بس`)
      else if(squeezed)setCloudNotice(FIT_NOTICE)
      const m=readJSON(VK.meta,null);if(m){const lr=await pushVaultLock({uid:cloudUidFor(scope),meta:m,scope});if(lr?.reason==='denied')refused+=1}
      if(refused)setErr(en?'The server refused the copy for this account, so nothing went up. Your documents stay on this phone. Sign in with the account that owns the vault.':'السيرفر رفض النسخة للحساب ده، فمفيش حاجة طلعت. مستنداتك محفوظة على التليفون. سجّل دخول بالحساب صاحب الخزنة.')
    }finally{setCloudBusy(false)}
  })
  // A new phone has no lock, so the PIN alone cannot derive the key. This pulls the lock down and installs
  // it, and it refuses when this phone already has a vault of its own: installing a different lock over
  // existing documents would strand them.
  const restoreLockFromCloud=guarded(async()=>{
    if(!cloudUidFor(scope)){setErr(en?'Sign in first so the copy belongs to your account.':'سجّل دخول الأول عشان النسخة تبقى على حسابك.');return}
    const rows=await dbGetAll()
    if(meta||rows.length){setErr(en?'This phone already has a vault. Unlock it with its own PIN.':'التليفون ده فيه خزنة بالفعل. افتحها برقمها السري.');return}
    setCloudBusy(true)
    try{
      setCloudEnabled(scope,true);setCloudOn(true)
      const pulled=await pullCloudLock({uid:cloudUidFor(scope),scope})
      if(!pulled.ok){
        if(pulled.reason==='bad-lock'){setErr(en?'The cloud lock is damaged. Nothing was put on this phone.':'قفل النسخة السحابية تالف. مفيش حاجة اتحطّت على التليفون.');return}
        if(pulled.reason==='denied'){setErr(en?'The server refused this account: it may not read the cloud copy. Sign in with the account that turned it on.':'السيرفر رفض الحساب ده: مش مسموح له يقرأ النسخة السحابية. سجّل دخول بالحساب اللي شغّلها.');return}
        setErr(pulled.reason==='unreachable'?(en?'Could not reach the cloud copy.':'تعذر الوصول للنسخة السحابية.'):(en?'No cloud copy was found for this account.':'مفيش نسخة سحابية للحساب ده.'));return
      }
      if(!pulled.meta){setErr(en?'No cloud copy was found for this account.':'مفيش نسخة سحابية للحساب ده.');return}
      localStorage.setItem(VK.meta,JSON.stringify(pulled.meta));setMeta(pulled.meta)
      // The lock is back, so the setup screen is over and the PIN prompt is what comes next.
      setIntroDone(true);setUnlocked(false);setImportedLock(true)
      setErr(en?'Lock restored. Enter the PIN you used before.':'تم استرجاع القفل. اكتب الرقم السري اللي استخدمته قبل كده.')
    }finally{setCloudBusy(false)}
  })
  // A lock that came from the cloud on a phone that had none can be undone. A damaged or wrong copy
  // must never leave someone behind a lock that opens nothing, with setup no longer reachable.
  const undoImportedLock=()=>{
    if(!window.confirm(en?'Remove the imported lock and go back to setup?':'تشيل القفل المستورد وترجع لشاشة الإعداد؟'))return
    try{localStorage.removeItem(VK.meta);localStorage.removeItem(VK.pin);localStorage.removeItem(ATTEMPTS_KEY)}catch{}
    setMeta(null);setLegacyHash('');setKey(null);setPinIn('');setErr('');setImportedLock(false);setIntroDone(false);setUnlocked(true)
  }
  const disableCloudCopy=()=>{
    if(!window.confirm(en?'Stop uploading to the cloud? The copy already there stays until it is deleted.':'توقف الرفع للسحابة؟ النسخة اللي هناك هتفضل لحد ما تتمسح.'))return
    setCloudEnabled(scope,false);setCloudOn(false);setCloudConflicts(0);setCloudNotice('');setStaleDocs(false)
  }
  if(!restoreReady||!scopeReady)return <div role="status" className="rounded-3xl bg-white p-5 text-sm dark:bg-night-2">{err||'بنراجع حالة استعادة الخزنة…'}</div>

  if(!introDone)return <div className="mx-auto max-w-md rounded-3xl border border-softgray bg-white p-6 shadow-sm dark:border-night-line dark:bg-night-2 space-y-4 text-right">
    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/15 text-brand-ink"><Lock size={26}/></div>
    <div className="text-center"><h2 className="text-lg font-bold text-nile dark:text-white">{en?'Welcome to Local Vault':'أهلاً بيك في الخزنة المحلية'}</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{en?'A private encrypted space for your documents on this device only':'مكان آمن لحفظ صور مستنداتك المهمة على جهازك فقط'}</p></div>
    <button onClick={()=>{try{localStorage.setItem(VK.intro,'1')}catch{};setIntroDone(true)}} className="w-full rounded-2xl bg-brand py-3 text-sm font-bold text-white">{en?'Set up Vault':'ابدأ إعداد الخزنة'}</button>
    {!!cloudUidFor(scope)&&<button type="button" disabled={cloudBusy||busy} onClick={restoreLockFromCloud} className="w-full rounded-2xl border border-line py-3 text-sm font-bold text-nile dark:border-night-line dark:text-slate-200">{cloudBusy?(en?'Checking the cloud…':'بجرّب السحابة…'):(en?'Restore the lock from the cloud':'استعيد القفل من السحابة')}</button>}
    {err&&<p role="alert" className="text-xs leading-6 text-red-600">{err}</p>}
    <div className="space-y-2 rounded-2xl bg-paper p-4 text-xs leading-6 text-slate-700 dark:bg-night dark:text-slate-300">
      <p>• احفظ صور البطاقة، جواز السفر، الرخص، وشهادات الميلاد مع تنبيه قبل انتهاء الصلاحية.</p>
      <p>• المستندات متشفّرة على تليفونك. لو فعّلت النسخة السحابية، بتترفع مشفّرة على حسابك، وتقدر ترجّعها على تليفون تاني بنفس الرقم السري.</p>
      <p>• تقدر تقفل الخزنة برقم سري (PIN) وتربطها ببصمة الجهاز في الخطوة الجاية.</p>
      <p>{en?'Keep your PIN and an encrypted backup in separate safe places. Support cannot recover the PIN or decrypt your files.':'احتفظ بالرقم السري والنسخة الاحتياطية المشفّرة في مكانين آمنين. الدعم ما يقدرش يسترجع الرقم أو يفك تشفير ملفاتك.'}</p>
    </div>
  </div>

  if(!unlocked)return <div className="mx-auto max-w-sm rounded-3xl bg-white p-6 text-center shadow-sm dark:bg-night-2 space-y-4">
    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald/10 text-brand-ink"><Lock size={26}/></div>
    <h2 className="text-lg font-bold">{en?'Vault Locked':'الخزنة مقفولة'}</h2>
    <p className="text-xs text-slate-500">{en?'Your documents are encrypted and stored locally.':'مستنداتك محفوظة ومشفّرة بخصوصية تامة.'}</p>
    <p className="rounded-xl bg-amber-50 p-3 text-start text-xs leading-6 text-amber-900 dark:bg-night-2 dark:text-amber-200">{en?'The vault is on this phone. Uninstalling the app loses what is on this phone. With the cloud copy on, you get it back on any phone with the lock and your PIN.':'الخزنة على التليفون ده. لو مسحت التطبيق، اللي على التليفون بتضيع. لو فعّلت النسخة السحابية، بترجّعها على أي تليفون بالقفل والرقم السري.'}</p>
    <form onSubmit={event=>{event.preventDefault();unlockPin()}} className="space-y-3">
      <input type="password" inputMode="numeric" autoComplete="off" value={pinIn} onChange={e=>setPinIn(e.target.value)} aria-label={en?'Vault PIN':'الرقم السري للخزنة'} placeholder={en?"Enter PIN":"أدخل الرقم السري"} className="w-full rounded-xl border border-slate-300 bg-paper p-3 text-center text-base tracking-widest dark:border-night-line dark:bg-night"/>
      <button disabled={busy||!pinIn.trim()} className="w-full rounded-2xl bg-brand py-3 text-sm font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">{busy?(en?'Checking…':'جاري التحقق…'):(en?'Unlock Vault':'فتح الخزنة')}</button>
    </form>
    {bioId&&<button onClick={unlockBio} className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-100 py-3 text-sm font-bold dark:bg-slate-700"><Fingerprint size={18}/>{en?'Unlock with Biometrics':'فتح ببصمة الجهاز'}</button>}
    {err&&<p role="alert" className="text-xs text-red-600">{err}</p>}
    {importedLock&&<button type="button" onClick={undoImportedLock} className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-line py-3 text-sm font-bold text-red-600 dark:border-night-line">{en?'Remove the imported lock':'امسح القفل المستورد وابدأ من جديد'}</button>}
    {!meta&&!!cloudUidFor(scope)&&<button type="button" disabled={cloudBusy||busy} onClick={restoreLockFromCloud} className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-line py-3 text-sm font-bold text-nile dark:border-night-line dark:text-slate-200"><Cloud size={16}/>{cloudBusy?(en?'Checking the cloud…':'بجرّب السحابة…'):(en?'Restore the lock from the cloud':'استعيد القفل من السحابة')}</button>}
    <details className="text-start text-xs leading-6">
      <summary className="cursor-pointer font-semibold">{en?'Forgot the PIN?':'نسيت الرقم السري؟'}</summary>
      <p>{en?'Try device biometrics if you enabled them. An encrypted backup still needs its original PIN. The files stay on this device, and support cannot unlock them.':'جرّب البصمة لو كنت فعّلتها. النسخة الاحتياطية المشفّرة بتحتاج الرقم السري الأصلي. الملفات هتفضل على جهازك، والدعم ما يقدرش يفتحها.'}</p>
    </details>
  </div>



  // The active selection lives on this device only, so a phone that just installed the app has none: an
  // empty selection with documents present would leave every one of them locked, right after a reinstall,
  // and the screen would read as if they were gone. With no stored choice the newest documents up to the
  // free limit are active; a stored choice always wins.
  const chosenFree=selectionWithinLimit(docs,freeDocs,policy.freeDocuments)
  const activeFree=chosenFree.length||!docs.length?chosenFree:docs.slice(0,policy.freeDocuments).map(d=>d.id)
  const chooseActiveBody=id=>{
    const next=[...freeDocs.filter(chosen=>chosen!==id),id].slice(-policy.freeDocuments)
    try{localStorage.setItem(VK.active,JSON.stringify(next))}catch{}
    setFreeDocs(next)
  }
  const chooseActive=id=>runVaultOperation(()=>chooseActiveBody(id)).catch(error=>setErr(failureText(error, 'ar')))
  const expiring=docs.filter(d=>d.expiry&&((new Date(d.expiry)-new Date())/86400000)<=60)

  // One export path for both places the button appears: the visible row below and the folded pair.
  const exportBackup=guarded(async()=>{const raw=await dbGetAll();const meta=readJSON(VK.meta,null);const blob=new Blob([JSON.stringify({v:2,scope,exportedAt:new Date().toISOString(),meta,docs:raw})],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`rafeeq-vault-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();markVaultBackup(localStorage,Date.now(),VK.backupAt)/* an export was pressed; this is not proof the file reached storage */})
  return <div className="space-y-4">
    {!lockSupported&&<p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">استيراد النسخ متوقف في المتصفح ده لأنه لا يدعم Web Locks. ملفاتك الحالية والقفل والتعديل متاحين. استخدم الخزنة في صفحة واحدة فقط، وافتح متصفحًا أحدث للاستيراد.</p>}
    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-start text-xs leading-6 text-amber-900 dark:border-amber-700 dark:bg-night-2 dark:text-amber-200">
      <p className="font-bold">{en?'Make a backup you keep':'اعمل نسخة احتياطية تحتفظ بيها'}</p>
      <p>{en?'Uninstalling the app loses what is on this phone. The cloud copy, when it is on, comes back with your PIN; this encrypted file opens with the original PIN.':'لو مسحت التطبيق، اللي على التليفون بتضيع. النسخة السحابية (لو مفعّلة) بترجع بالرقم السري، والملف المشفّر ده بيفتح بالرقم السري الأصلي.'}</p>
      <button type="button" onClick={exportBackup} className="mt-2 inline-flex min-h-11 items-center gap-1 rounded-xl bg-brand px-3 py-1.5 font-bold text-white"><Share2 size={14}/>{en?'Download a backup now':'نزّل نسخة احتياطية الآن'}</button>
    </div>
    {keptCopy&&<div className="rounded-2xl border border-line bg-paper p-3 text-start text-xs leading-6 dark:border-night-line dark:bg-night-2">
      <p>{en?`An older copy of this vault is still on the phone (${arDate(new Date(keptCopy.at))}). It is encrypted with the same PIN and only this account can open it.`:`فيه نسخة أقدم من الخزنة لسه محفوظة على التليفون (${arDate(new Date(keptCopy.at))}). مشفّرة بنفس الرقم السري، والحساب ده بس اللي يقدر يفتحها.`}</p>
      <p className="text-slate-500 dark:text-slate-400">{en?`It is removed on its own after ${keptCopy.needsDays} days and ${keptCopy.needsOpens} opened documents (${keptCopy.opened} so far).`:`بتتشال لوحدها بعد ${keptCopy.needsDays} أيام و${keptCopy.needsOpens} مستندات مفتوحة (${keptCopy.opened} لحد دلوقتي).`}</p>
      <button type="button" onClick={async()=>{if(!window.confirm(en?'Delete the older copy now?':'تمسح النسخة القديمة دلوقتي؟'))return;await dropLegacyCopy(scope);setKeptCopy(null)}} className="mt-2 inline-flex min-h-11 items-center gap-1 rounded-xl border border-line px-3 py-1.5 font-bold text-red-600 dark:border-night-line"><Trash2 size={14}/>{en?'Delete the older copy':'امسح النسخة القديمة'}</button>
    </div>}
    {cloudNotice&&<div role="status" className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-start text-xs leading-6 text-amber-900 dark:border-amber-700 dark:bg-night-2 dark:text-amber-200">{cloudNotice}</div>}
    {staleDocs&&<div role="status" className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-start text-xs leading-6 text-amber-900 dark:border-amber-700 dark:bg-night-2 dark:text-amber-200">{en?'The list may be out of date after the last sync.':'القايمة ممكن تكون مش محدّثة بعد آخر سينك.'}<button type="button" onClick={()=>{if(key)void reloadDocsWhenFree(key)}} className="mt-2 inline-flex min-h-11 items-center gap-1 rounded-xl border border-line px-3 py-1.5 font-bold dark:border-night-line">{en?'Refresh the list':'حدّث القايمة'}</button></div>}
    {cloudConflicts>0&&<div role="status" className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-start text-xs leading-6 text-amber-900 dark:border-amber-700 dark:bg-night-2 dark:text-amber-200">{en?`${cloudConflicts} document(s) were changed on another device. This phone keeps its own copy; nothing was overwritten.`:`${cloudConflicts} مستند اتغيّروا على جهاز تاني. التليفون ده محتفظ بنسخته، ومفيش حاجة اتكتب عليها.`}</div>}
    <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="font-bold text-base">{en?'Local Vault':'الخزنة المحلية'}</h2><p className="text-xs text-slate-500 dark:text-slate-400">{en?'Encrypted on this phone · Cloud copy is opt-in and stays encrypted':'مشفّرة على التليفون · النسخة السحابية اختيارية وبتفضل مشفّرة'}</p></div>
        <button onClick={()=>{setEditDoc(null);setTitle('');setExpiry('');setImgs([]);setAdding(!adding);setErr('')}} className="inline-flex min-h-11 items-center gap-1 rounded-2xl bg-brand px-3.5 py-2 text-xs font-bold text-white"><Plus size={15}/>{en?'Add Document':'إضافة مستند'}</button>
      </div>
      {remBlocked&&<p role="status" className="text-xs font-semibold leading-5 text-amber-700 dark:text-amber-300">{en?'Notifications are refused, so document-expiry reminders will not arrive. Allow them from «App permissions».':'الإشعارات مرفوضة، فتذكيرات انتهاء المستندات مش هتوصلك. اسمح بيها من «أذونات التطبيق».'}</p>}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {overwriteOpen&&!hasPin&&<button type="button" onClick={startOverAnyway} className="w-full rounded-xl border border-red-300 px-3 py-2 text-xs font-bold leading-5 text-red-600 dark:border-red-700">{en?'Start a new lock anyway — the documents already saved stay locked for good':'ابدأ قفل جديد رغم كده — والمستندات المحفوظة هتفضل مقفولة للأبد'}</button>}
        {!hasPin?<div className="flex w-full min-w-0 gap-2"><input type="password" inputMode="numeric" value={pinSet} onChange={e=>setPinSet(e.target.value)} placeholder="عيّن رقم سري للخزنة (6+ أرقام)" className="min-w-0 flex-1 rounded-xl border-2 border-navy bg-white px-3 py-2 font-bold dark:border-mint dark:bg-night"/><button onClick={saveNewPin} className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-xl border border-navy px-3 py-1.5 font-bold text-navy dark:border-mint dark:text-mint">حفظ القفل</button></div>
        :<><button onClick={lock} className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 font-bold dark:bg-slate-700"><Lock size={13}/>{en?'Lock':'قفل الآن'}</button>
        {!bioId&&<button onClick={registerBio} className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 font-bold dark:bg-slate-700"><Fingerprint size={13}/>{en?'Enable Biometrics':'تفعيل البصمة'}</button>}
        <button onClick={removePin} className="inline-flex min-h-11 items-center gap-1 rounded-xl text-red-600 px-2 py-1.5"><Unlock size={13}/>{en?'Remove Lock':'إلغاء القفل'}</button></>}
        {/* Backup and restore are the two controls here that are not about today: they are a yearly chore, and
            one of them replaces the vault's contents. They sat in the same row as «قفل الآن» and the biometric
            toggle at the same weight. Locking, the fingerprint and removing the lock stay exactly where they were,
            because those are the ones a person reaches for; the backup pair folds behind a row that names it. */}
        <details className="w-full text-xs">
          <summary className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-xl bg-paper px-3 font-bold text-nile dark:bg-night dark:text-slate-200">{en?'Backup and restore':'نسخة احتياطية'}</summary>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" onClick={exportBackup} className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-brand/10 px-3 py-1.5 font-bold text-brand-ink dark:bg-night dark:text-mint">{hasPin?(en?'Encrypted backup':'نسخة احتياطية مشفّرة'):(en?'Local backup':'نسخة احتياطية محلية')}</button>
            <label className="cursor-pointer inline-flex min-h-11 items-center gap-1 rounded-xl bg-paper px-3 py-1.5 font-bold text-nile dark:bg-night dark:text-slate-200">{en?'Restore Backup':'استيراد نسخة'}<input aria-label="ملف نسخة الخزنة" disabled={restoreBusy||loading||saving||busy} type="file" accept=".json,application/json" className="hidden" onChange={event=>{setRestoreFile(event.target.files?.[0]||null);setRestorePin('');setErr('');event.target.value=''}}/></label>
            <button type="button" disabled={cloudBusy} onClick={cloudOn?disableCloudCopy:enableCloudCopy} className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-paper px-3 py-1.5 font-bold text-nile dark:bg-night dark:text-slate-200"><Cloud size={14}/>{cloudOn?(en?'Cloud copy: on':'النسخة السحابية: مفعّلة'):(en?'Turn on the cloud copy':'فعّل النسخة السحابية')}</button>
          </div>
        </details>
        {restoreFile&&<div className="w-full space-y-2 rounded-xl border border-line p-3 text-xs">
          <p className="break-words">النسخة: {restoreFile.name}. الاستيراد لخزنة فارغة فقط. اقفل صفحات رفيق القديمة المفتوحة قبل الاستيراد. الملف هيتراجع بالكامل قبل حفظ أي مستند، ومش بيتبعت لأي سيرفر.</p>
          <p>لو النسخة مشفرة، اكتب رقمها السري الأصلي هنا على جهازك. النسخة غير المشفرة لا تحتاج رقمًا، ولو خزنتك مقفولة بالفعل هتحتفظ بقفلها الحالي. النسخة المشفرة بتستخدم قفل النسخة الأصلي.</p>
          <label className="block" htmlFor="vault-backup-pin">الرقم السري الأصلي للنسخة المشفرة</label>
          <input id="vault-backup-pin" aria-label="الرقم السري الأصلي للنسخة" type="password" autoComplete="off" disabled={restoreBusy} value={restorePin} onChange={e=>setRestorePin(e.target.value)} className="min-w-0 w-full rounded-xl border border-line p-2 dark:bg-night"/>
          <div className="flex flex-wrap gap-2"><button type="button" disabled={restoreBusy||loading} onClick={importBackup} className="rounded-xl bg-brand px-3 py-2 font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">{restoreBusy?'جاري التحقق والاستيراد…':'تحقق واستورد النسخة'}</button><button disabled={restoreBusy} type="button" onClick={()=>{setRestoreFile(null);setRestorePin('')}} className="rounded-xl border border-line px-3 py-2">إلغاء الاستيراد</button></div>
        </div>}

      </div>
      {err&&!isPro&&err===proLimitMessage('document',policy)&&<ProLimitCard text={err}/>}
      {err&&!(!isPro&&err===proLimitMessage('document',policy))&&<p className="text-xs text-red-600">{err}</p>}
    </div>

    {!!expiring.length&&<div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 dark:bg-amber-900/30 dark:border-amber-700 dark:text-amber-200 flex items-center gap-2">
      <AlertTriangle size={16} className="shrink-0"/><span>مستندات قربت تنتهي أو انتهت: {expiring.map(d=>`${d.title} (${arDate(d.expiry)})`).join(' · ')}</span>
    </div>}

    {adding&&<div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3 text-xs">
      <h3 className="grid h-10 w-10 place-items-center rounded-full bg-emerald/10 text-brand-ink dark:text-mint">{editDoc?(en?'Edit document':'تعديل المستند'):(en?'New Document':'مستند جديد')}</h3>
      <select value={cat} onChange={e=>setCat(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-paper p-2.5 dark:border-night-line dark:bg-night">
        {CATS.map(c=><option key={c} value={c}>{c}</option>)}
      </select>
      <input type="text" value={title} onChange={e=>setTitle(e.target.value)} placeholder={cat==='أوراق أخرى'?'اسم المستند (إجباري)':'اسم أو وصف للمستند (اختياري)'} className="w-full rounded-xl border border-slate-300 bg-paper p-2.5 dark:border-night-line dark:bg-night"/>
      <div><label className="block mb-1 text-slate-500">تاريخ الانتهاء للتذكير (اختياري):</label><DateInput  value={expiry} onChange={e=>setExpiry(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-paper p-2.5 dark:border-night-line dark:bg-night"/></div>
      <div className="space-y-2">
        <details className="rounded-xl border border-dashed border-brand bg-emerald/10 px-4 py-2.5 text-brand-ink">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-bold">
            <Plus size={15}/>{imgs.length?`إضافة صورة أخرى (تم اختيار ${imgs.length})`:(en?'Add a photo':'أضف صورة')}
          </summary>
          <div className="mt-2 flex flex-wrap gap-2">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-white px-3 font-bold dark:border-night-line dark:bg-night-2">{en?'Camera':'الكاميرا'}
              <input type="file" accept="image/*" capture="environment" disabled={cropBusy} className="hidden" onChange={e=>{addImageFiles(e.target.files);e.target.value=''}}/>
            </label>
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-white px-3 font-bold dark:border-night-line dark:bg-night-2">{en?'Gallery':'المعرض'}
              <input type="file" accept="image/*" multiple disabled={cropBusy} className="hidden" onChange={e=>{addImageFiles(e.target.files);e.target.value=''}}/>
            </label>
          </div>
        </details>
        {!!imgs.length&&<div className="flex flex-wrap gap-2">{imgs.map((src,idx)=><div key={idx} className="relative">
          <img src={src} alt="" className="h-20 w-20 rounded-xl object-cover border border-slate-200"/>
          <button onClick={()=>setImgs(imgs.filter((_,i)=>i!==idx))} className="absolute -top-1.5 -left-1.5 rounded-full bg-red-600 p-0.5 text-white"><X size={12}/></button>
        </div>)}</div>}
      </div>
      {loading&&<p role="status" className="text-xs">{en?'You can save within Free limits while we confirm your plan.':'تقدر تحفظ ضمن حدود المجاني لحد ما الباقة تتأكد.'}</p>}
      <div className="flex gap-2">
        <button disabled={saving||cropBusy} onClick={saveDoc} className="flex-1 rounded-2xl bg-brand py-2.5 font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">{saving?(en?'Saving...':'جاري الحفظ...'):(en?'Save to Vault':'حفظ في الخزنة')}</button>
        <button onClick={()=>{setAdding(false);setImgs([])}} className="rounded-2xl bg-slate-100 px-4 py-2.5 font-bold dark:bg-slate-700">إلغاء</button>
      </div>
    </div>}

    {!isPro&&docs.length>policy.freeDocuments&&<p className="rounded-xl bg-paper p-3 text-sm dark:bg-night">{en?'Choose the documents to keep active. The rest are not deleted: download or delete them whenever you want.':'اختار المستندات اللي تفضل نشطة. الباقي مش بيتمسح: تقدر تحمّله أو تحذفه وقت ما تحب.'}</p>}
    {isPro&&docs.length>1&&<div className="flex flex-wrap gap-2" role="group" aria-label={en?'Filter by category':'فلتر حسب النوع'}>
      {['',...new Set(docs.map(d=>d.cat))].map(c=><button type="button" key={c||'all'} aria-pressed={catFilter===c} onClick={()=>setCatFilter(c)} className={'rounded-full border px-3 py-1 text-xs font-bold '+(catFilter===c?'border-brand bg-brand text-white':'border-line')}>{c||(en?'All':'الكل')}</button>)}
    </div>}
    {docs.filter(d=>!isPro||!catFilter||d.cat===catFilter).map(d=>{
      const locked=!isPro&&!activeFree.includes(d.id)
      const list=d.images||[d.front,d.back].filter(Boolean)
      return <div key={d.id} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div><p className="grid h-10 w-10 place-items-center rounded-full bg-emerald/10 text-brand-ink dark:text-mint">{d.title}</p><p className="text-xs text-slate-500">{d.cat} · {list.length} صورة{d.expiry?` · ينتهي ${arDate(d.expiry)}`:''}</p></div>
          <button onClick={async()=>{if(await askConfirm({message:'حذف المستند من الجهاز؟',confirmText:'حذف',danger:true}))deleteDoc(d.id)}} className="text-slate-400 hover:text-red-600"><Trash2 size={16}/></button>
        </div>
        {locked&&<div className="space-y-1">
          <button type="button" onClick={()=>chooseActive(d.id)} className="rounded-lg border border-line px-3 py-2 text-xs">{en?'Keep active on Free':'اختار كمستند نشط'}</button>
          {/* The document is the person's own: export stays open on every document, and the lock is only
              about working inside the app. Saying it here keeps it from being a surprise. */}
          <p className="text-xs text-slate-500 dark:text-slate-400">{en?'Export works on every document. Viewing and editing inside the app needs Rafeeq Pro.':'التصدير متاح لكل المستندات، بس العرض والتعديل جوه التطبيق محتاج رفيق Pro.'}</p>
        </div>}
        {!locked&&<div className="flex gap-2 overflow-x-auto">{list.map((src,i)=><img key={i} src={src} alt={d.title} onClick={()=>setView(d)} className="h-24 w-32 shrink-0 cursor-pointer rounded-xl object-cover border border-slate-200 dark:border-night-line transition-opacity active:opacity-[.88]"/>)}</div>}
        <div className="flex flex-wrap gap-2 text-xs">
          <button type="button" disabled={locked||loading||saving} onClick={()=>{setEditDoc(d);setCat(d.cat);setTitle(d.title);setExpiry(d.expiry||'');setImgs(list);setAdding(true)}} className="rounded-xl border border-line px-3 py-1.5 font-bold">{en?'Edit':'تعديل'}</button>
          <button disabled={locked} onClick={()=>setView(d)} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 font-bold dark:bg-slate-700"><Eye size={13}/>عرض</button>
          <button onClick={()=>shareDoc(d)} className="inline-flex items-center gap-1 rounded-xl bg-brand px-3 py-1.5 font-bold text-white"><Share2 size={13}/>{en?'Share Image':'مشاركة صورة'}</button>
          <button onClick={()=>exportPdfDoc(d,'share')} className="inline-flex items-center gap-1 rounded-xl bg-nile px-3 py-1.5 font-bold text-white"><Share2 size={13}/>{en?'Share PDF':'مشاركة PDF'}</button>
          <button onClick={()=>exportPdfDoc(d,'download')} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 font-bold dark:bg-slate-700"><Printer size={13}/>{en?'Download PDF':'تحميل PDF'}</button>
        </div>
      </div>
    })}

    {!docs.length&&!adding&&<div className="rounded-3xl bg-white p-6 text-center text-xs text-slate-500 dark:bg-night-2">{en?'Vault is empty. Tap "Add Document" to safely store your ID or papers on this device.':'الخزنة فاضية. اضغط «إضافة مستند» لحفظ بطاقتك أو أوراقك على جهازك بأمان.'}</div>}

    {view&&createPortal(<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={()=>setView(null)}>
      <div ref={viewPanelRef} role="dialog" aria-modal="true" aria-label="عرض المستند" tabIndex={-1} className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-4 dark:bg-night-2 space-y-3" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between"><h3 className="font-bold">{view.title}</h3><button onClick={()=>setView(null)}><X size={20}/></button></div>
        {(view.images||[view.front,view.back].filter(Boolean)).map((src,i)=><img key={i} src={src} alt="" className="w-full rounded-xl"/>)}
      </div>
    </div>, document.body)}
    {cropSrc&&createPortal(<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3">
      <div ref={cropPanelRef} role="dialog" aria-modal="true" aria-label={en?'Scan document page':'ماسح صفحة المستند'} tabIndex={-1} className="max-h-[90dvh] w-full max-w-md space-y-3 overflow-auto rounded-3xl bg-white p-4 dark:bg-night-2">
        <div className="flex items-center justify-between"><h3 className="font-bold">{en?'Scan document page':'ماسح صفحة المستند'}{cropQueue.current.length>0&&<span className="ms-2 text-xs">{en?'Remaining':'باقي'} {cropQueue.current.length}</span>}</h3><button type="button" aria-label={en?'Close':'إغلاق'} disabled={cropBusy} onClick={skipScan}><X size={18}/></button></div>
        {cropPreview&&<div className="relative mx-auto w-fit max-w-full overflow-hidden rounded-xl" dir="ltr">
          <img src={cropPreview} alt={en?'Page preview':'معاينة الصفحة'} className="block max-h-56 max-w-full"/>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full text-brand">
            <polygon points={corners.map(pair=>pair.join(',')).join(' ')} fill="currentColor" fillOpacity=".2" stroke="white" strokeWidth="1"/>
          </svg>
        </div>}
        <div className="grid grid-cols-2 gap-2 text-xs">
          {(en?['Top left','Top right','Bottom right','Bottom left']:['فوق شمال','فوق يمين','تحت يمين','تحت شمال']).map((label,index)=><fieldset key={label} className="min-w-0 rounded-lg border border-line px-2 dark:border-night-line">
            <legend className="px-1 font-semibold">{label}</legend>
            {(en?['Horizontal','Vertical']:['أفقي','رأسي']).map((axis,coordinate)=><label key={axis} className="block">{axis}<input className="block w-full" type="range" min="0" max="100" dir="ltr" value={corners[index][coordinate]} onChange={event=>{const value=Number(event.target.value);setCorners(points=>points.map((pair,i)=>i===index?pair.map((old,j)=>j===coordinate?value:old):pair))}}/></label>)}
          </fieldset>)}
        </div>
        {scanError&&<p className="text-xs text-rose-700 dark:text-rose-300" role="alert">{scanError}</p>}
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={cropEnhance} onChange={event=>setCropEnhance(event.target.checked)}/>{en?'Enhance contrast':'حسّن التباين'}</label>
        <div className="flex flex-wrap gap-2 text-xs">
          <button type="button" disabled={cropBusy} onClick={()=>{setCropRotation(value=>(value+90)%360);setCorners(DEFAULT_DOCUMENT_CORNERS)}} className="rounded-xl bg-slate-100 px-3 py-2 font-bold dark:bg-night">{en?'Rotate 90°':'تدوير 90°'}</button>
          <button type="button" disabled={cropBusy} onClick={()=>applyCrop(true)} className="rounded-xl bg-slate-100 px-3 py-2 font-bold dark:bg-night">{en?'Keep full image':'احتفظ بالصورة كاملة'}</button>
          <button type="button" disabled={cropBusy} onClick={()=>applyCrop()} className="flex-1 rounded-xl bg-brand py-2 font-bold text-white">{en?'Correct and add page':'صحّح وأضف الصفحة'}</button>
        </div>
      </div>
    </div>, document.body)}
  </div>
}


