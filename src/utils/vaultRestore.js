import {openVaultDatabase,VAULT_DOCUMENTS,VAULT_KEYS} from './vaultStorage.js'
import {VAULT_META_KEY,LEGACY_PIN_KEY,ATTEMPTS_KEY,openVault,unsealDoc,sealDoc} from './vaultCrypto.js'
import {VAULT_KEY_NAMES,getVaultScope,vaultKey} from './vaultScope.js'
import {vt} from './vaultI18n.js'
export const VAULT_RESTORE_JOURNAL=VAULT_KEY_NAMES.restoreJournal
const MARKER='restore-commit'
const META_BASE_NAMES=[VAULT_KEY_NAMES.meta,VAULT_KEY_NAMES.legacyPin,VAULT_KEY_NAMES.attempts,VAULT_KEY_NAMES.bio,VAULT_KEY_NAMES.active]
const metaKeys=scope=>META_BASE_NAMES.map(name=>vaultKey(name,scope))
const boxOK=box=>box&&typeof box.iv==='string'&&typeof box.ct==='string'&&/^[A-Za-z0-9+/]+={0,2}$/.test(box.iv)&&/^[A-Za-z0-9+/]+={0,2}$/.test(box.ct)&&box.iv.length===16&&box.ct.length>=24
function plainOK(row){return row&&typeof row==='object'&&!Array.isArray(row)&&typeof row.id==='string'&&row.id.length>0&&row.id.length<=200&&Number.isFinite(row.createdAt)&&['cat','title','expiry','front','back'].every(k=>row[k]===undefined||typeof row[k]==='string')&&(row.images===undefined||Array.isArray(row.images)&&row.images.every(x=>typeof x==='string'&&/^data:image\/(jpeg|png|webp|gif);base64,/.test(x)))&&['front','back'].every(k=>!row[k]||/^data:image\/(jpeg|png|webp|gif);base64,/.test(row[k]))}
export async function validateVaultBackup(value,{policy,isPro,fileBytes,pin=''}){
 if(!value||![undefined,1,2].includes(value.v)||!Array.isArray(value.docs)||value.docs.length>(isPro?policy.proDocuments:policy.freeDocuments)||fileBytes>policy.vaultMiB*1048576)throw Error(vt('ملف النسخة غير صالح أو خارج حدود الباقة.'))
 const meta=value.meta||null
 if(meta&&!(meta.v===2&&typeof meta.salt==='string'&&/^[A-Za-z0-9+/]+={0,2}$/.test(meta.salt)&&meta.salt.length===24&&(meta.iterations===undefined||Number.isInteger(meta.iterations)&&meta.iterations>=1000&&meta.iterations<=1000000)&&boxOK(meta.verifier)))throw Error(vt('بيانات قفل النسخة غير صالحة.'))
 let key=null
 if(meta){key=await openVault(pin,meta);if(!key)throw Error(vt('الرقم السري الأصلي للنسخة غير صحيح أو النسخة تالفة.'))}
 const ids=new Set(),docs=[]
 for(const row of value.docs){
  if(!row||typeof row!=='object'||Array.isArray(row)||ids.has(row.id)||typeof row.id!=='string'||!row.id||!Number.isFinite(row.createdAt)||new Blob([JSON.stringify(row)]).size>policy.documentMiB*1048576)throw Error(vt('مستند مكرر أو غير صالح في النسخة.'))
  ids.add(row.id)
  if(row.enc){if(!meta||!boxOK(row.enc))throw Error(vt('مستند مشفر بدون قفل صالح.'));let plain;try{plain=await unsealDoc(key,row)}catch{throw Error(vt('تعذر فك مستند في النسخة، لم يتم استيراد أي مستند.'))}if(!plainOK(plain)||plain.id!==row.id||plain.createdAt!==row.createdAt)throw Error(vt('محتوى المستند أو هوية المستند غير صالحة.'));docs.push(plain)}
  else {if(!plainOK(row))throw Error(vt('محتوى المستند غير صالح.'));docs.push(row)}
 }
 return {docs,meta,key}
}
async function transaction(db,stores,mode,fn){return new Promise((resolve,reject)=>{const tx=db.transaction(stores,mode);let result;try{result=fn(tx)}catch(e){tx.abort();reject(e);return}tx.oncomplete=()=>resolve(typeof result==='function'?result():result);tx.onabort=()=>reject(tx.error||Error(vt('تعذر إتمام استيراد النسخة.')));tx.onerror=()=>{}})}
function restoreMetadata(storage,values,keys){for(const k of keys){if(values[k]===null)storage.removeItem(k);else storage.setItem(k,values[k])}}
export async function recoverVaultRestore({storage=localStorage,scope=getVaultScope(),open=()=>openVaultDatabase(scope)}={}){
 const META_KEYS=metaKeys(scope),journalKey=vaultKey(VAULT_RESTORE_JOURNAL,scope)
 const raw=storage.getItem(journalKey);if(!raw)return {recovered:false}
 let j;try{j=JSON.parse(raw)}catch{throw Error(vt('تعذر قراءة سجل استعادة الخزنة. احتفظ بنسختك ولا تغيّر القفل.'))}
 if(j?.v!==1||typeof j.id!=='string'||!j.before||!j.after||META_KEYS.some(k=>![null,'string'].includes(j.before[k]===null?null:typeof j.before[k])||![null,'string'].includes(j.after[k]===null?null:typeof j.after[k])))throw Error(vt('سجل استعادة الخزنة غير صالح. لم يتم تغييره.'))
 const db=await open();try{
  const marker=await transaction(db,[VAULT_KEYS],'readonly',tx=>{const r=tx.objectStore(VAULT_KEYS).get(MARKER);return()=>r.result})
  const committed=marker?.token===j.id
  restoreMetadata(storage,committed?j.after:j.before,META_KEYS)
  storage.removeItem(journalKey)
  return {recovered:true,committed}
 }finally{db.close()}
}
export async function restoreVaultBackup(backup,{storage=localStorage,scope=getVaultScope(),open=()=>openVaultDatabase(scope),assertCurrent=()=>{}}={}){
 const META_KEYS=metaKeys(scope),journalKey=vaultKey(VAULT_RESTORE_JOURNAL,scope)
 assertCurrent()
 if(storage.getItem(journalKey))throw Error(vt('استعادة سابقة محتاجة تسوية قبل استيراد جديد.'))
 const records=backup.meta?await Promise.all(backup.docs.map(row=>sealDoc(backup.key,row))):backup.docs
 assertCurrent()
 const before=Object.fromEntries(META_KEYS.map(k=>[k,storage.getItem(k)])),after=Object.fromEntries(META_KEYS.map(k=>[k,null]));after[META_KEYS[0]]=backup.meta?JSON.stringify(backup.meta):null
 const id=crypto.randomUUID();storage.setItem(journalKey,JSON.stringify({v:1,id,before,after}))
 const db=await open()
 try{
  assertCurrent()
  await transaction(db,[VAULT_DOCUMENTS,VAULT_KEYS],'readwrite',tx=>{const docs=tx.objectStore(VAULT_DOCUMENTS),keys=tx.objectStore(VAULT_KEYS),count=docs.count();count.onsuccess=()=>{try{assertCurrent()}catch{tx.abort();return}if(count.result){tx.abort();return}for(const row of records)docs.add(row);keys.delete('bio');keys.put({id:MARKER,token:id})}})
 }catch(error){await recoverVaultRestore({storage,scope,open});throw error}finally{db.close()}
 const result=await recoverVaultRestore({storage,scope,open});if(!result.committed)throw Error(vt('تعذر تأكيد استيراد النسخة.'))
 return backup
}
export async function withVaultRestoreLock(fn){if(!navigator.locks?.request)throw Error(vt('المتصفح لا يدعم تنسيق عمليات الخزنة بأمان. التعديل والقفل والاستيراد متوقفين هنا. ملفاتك محفوظة، افتح متصفحًا أحدث لاستخدامها.'));return navigator.locks.request('rafeeq-vault-restore',fn)}

