import {createHmac,timingSafeEqual} from 'node:crypto'
import {requireStaff} from './_auth.js'
import {authorizeExport} from './_customerExport.js'
import {getServiceAccount,getGoogleAccessToken,isSafeId} from './_firebaseAdmin.js'
const SCOPES=['https://www.googleapis.com/auth/identitytoolkit','https://www.googleapis.com/auth/cloud-platform']
const FIELDS='nextPageToken,users(localId,email,emailVerified,displayName,disabled,providerUserInfo(providerId))'
const sign=(s,key)=>createHmac('sha256',key).update('auth-directory:'+s).digest('base64url')
function cursorOf(state,key){const value=Buffer.from(JSON.stringify(state)).toString('base64url');return value+'.'+sign(value,key)}
function readCursor(raw,key,actor,now){
 try{if(typeof raw!=='string'||raw.length>16000)return null;const [value,sig,...rest]=raw.split('.');const expected=Buffer.from(sign(value,key)),actual=Buffer.from(sig||'');if(rest.length||expected.length!==actual.length||!timingSafeEqual(expected,actual))return null;const state=JSON.parse(Buffer.from(value,'base64url'));return state.actor===actor&&Number.isFinite(state.at)&&now>=state.at&&now-state.at<10*60000&&typeof state.position==='string'?state:null}catch{return null}
}
export function createAuthDirectoryHandler({checkStaff=requireStaff,serviceAccount=getServiceAccount,token=getGoogleAccessToken,fetcher=fetch,now=Date.now}={}){
 return async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store, max-age=0');res.setHeader('CDN-Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff')
  const staff=await checkStaff(req)
  if(!staff.ok||staff.role!=='owner')return res.status(staff.ok?403:staff.status).json({error:'دليل حسابات الدخول متاح للمالك بس.'})
  const sa=serviceAccount();if(!sa)return res.status(503).json({error:'خدمة دليل الدخول غير متاحة.', code:'auth_directory_unavailable'})
  const access=authorizeExport(staff,req.headers.authorization?.slice(7)||'',sa.project_id,now())
  if(access!==200)return res.status(access).json({error:'أكد دخولك بجوجل من جديد لقراءة حسابات الدخول.'})
  const body=req.body||{},lookup=body.uid??''
  if(typeof lookup!=='string'||lookup&&!isSafeId(lookup)||lookup&&body.cursor)return res.status(400).json({error:'هوية الحساب أو المؤشر غير صالح.'})
  const state=body.cursor?readCursor(body.cursor,sa.private_key,staff.email,now()):{actor:staff.email,at:now(),position:''}
  if(!state)return res.status(400).json({error:'رابط الاستكمال انتهى أو غير صالح. ابدأ الدليل من جديد.'})
  try{
   const bearer=await token(sa,SCOPES),params=new URLSearchParams({fields:FIELDS}),root=`https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}`
   if(!lookup){params.set('maxResults','100');if(state.position)params.set('nextPageToken',state.position)}
   const response=await fetcher(`${root}/accounts:${lookup?'lookup':'batchGet'}?${params}`,{method:lookup?'POST':'GET',headers:{Authorization:`Bearer ${bearer}`,'Content-Type':'application/json'},...(lookup?{body:JSON.stringify({localId:[lookup]})}:{}),signal:AbortSignal.timeout(12000)})
   if(!response.ok)throw Error('source')
   const data=await response.json();if(data.users!==undefined&&!Array.isArray(data.users)||data.nextPageToken!==undefined&&typeof data.nextPageToken!=='string'||(data.users||[]).length>100)throw Error('shape')
   const rows=(data.users||[]).map(row=>{if(!isSafeId(row.localId)||lookup&&row.localId!==lookup)throw Error('identity');return{uid:row.localId,...Object.fromEntries(['email','displayName'].filter(k=>typeof row[k]==='string').map(k=>[k,row[k]])),verified:row.emailVerified===true,disabled:row.disabled===true,providers:(Array.isArray(row.providerUserInfo)?row.providerUserInfo:[]).map(p=>p.providerId).filter(p=>typeof p==='string')}})
   if(new Set(rows.map(r=>r.uid)).size!==rows.length)throw Error('duplicate')
   const cursor=!lookup&&data.nextPageToken?cursorOf({...state,position:data.nextPageToken},sa.private_key):null
   return res.status(200).json({ok:true,rows,cursor,readAt:new Date(now()).toISOString()})
  }catch{return res.status(503).json({error:'دفعة حسابات الدخول ما اتأكدتش. النتائج السابقة محفوظة؛ أعد نفس المحاولة.', code:'auth_directory_batch_unconfirmed'})}
 }
}
export const handleAuthDirectory=createAuthDirectoryHandler()
