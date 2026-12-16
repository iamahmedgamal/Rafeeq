import {catalogBusValue} from './_catalogBusSafety.js'
import {catalogGuideValue} from './_catalogGuideSafety.js'
import {catalogTrainValue} from './_catalogTrainSafety.js'
import {catalogIntercityValue} from './_catalogIntercitySafety.js'
import {catalogSchoolValue} from './_catalogSchoolSafety.js'
import {catalogServiceValue} from './_catalogServiceSafety.js'
import { matchesCatalogReview } from '../src/admin/catalogReview.js'
import { createHash, randomUUID } from 'node:crypto'
import { requireStaff } from './_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, isSafeId, partialUpdateWrite } from './_firebaseAdmin.js'
import { CATALOG_TYPES } from '../src/utils/catalogImport.js'
// The guide kind is served by this API but deliberately kept out of the dashboard's catalog tree - the dashboard
// reads CATALOG_TYPES, and tests/packPublishDoor.test.mjs holds the line that family guides are not in it. So the
// server extends the map instead of the shared one, and both readers get what they were promised.
const SERVER_TYPES = {
  ...CATALOG_TYPES,
  guides: { collection: 'familyGuides', label: 'دليل الأسرة (سؤال وجواب)', fields: ['type', 'q', 'a', 'age', 'source', 'sourceUrl', 'verifiedAt', 'note'], required: ['q'] }
}
import { PUBLIC_BUSES } from '../src/data/transit.js'
import { isValidHttpsUrl } from '../src/utils/dataValidation.js'
import { normalizeProduct, productBrowseKeys, productSearchKeys } from '../src/utils/products.js'
import { BUILTIN } from '../src/data/services.js'

const listFields=new Set(['docs','steps','stops','stopTimes'])
const text=(value,max)=>typeof value==='string'&&value.trim()&&value.length<=max?value.trim():null
const clock=value=>typeof value==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(value)
export function normalizeCatalogRow(kind,row) {
  if(!Object.hasOwn(SERVER_TYPES,kind)||!row||Object.getPrototypeOf(row)!==Object.prototype)return null
  const target=SERVER_TYPES[kind]
  if(kind==='products'){
    if(Object.keys(row).some(key=>!['id','source','verifiedAt',...target.fields].includes(key)))return null
    let alts=row.alternatives, aliases=row.aliases
    if(typeof alts==='string'){try{alts=JSON.parse(alts)}catch{return null}}
    if(typeof aliases==='string'){try{aliases=JSON.parse(aliases)}catch{aliases=aliases.split('|').map(x=>x.trim()).filter(Boolean)}}
    const product=normalizeProduct({...row,alternatives:alts,aliases})
    if(!product)return null
    if(row.id&&!isSafeId(row.id))return null
    const id=row.id||product.gtin||'prod_'+createHash('sha256').update([product.name,product.brand,product.parent].join('|').toLowerCase()).digest('hex').slice(0,24)
    return {id,value:{...product,listed:true,searchKeys:productSearchKeys(product),browseKeys:productBrowseKeys(product)}}
  }
  if (Object.keys(row).some(key=>!['id','source','verifiedAt',...target.fields].includes(key)))return null
  if(!isValidHttpsUrl(row.source)||row.source.length>500||!/^\d{4}-\d{2}-\d{2}$/.test(row.verifiedAt||''))return null
  const time=new Date(row.verifiedAt)
  if(!Number.isFinite(+time)||time.toISOString().slice(0,10)!==row.verifiedAt||time.getTime()>Date.now())return null
  const normalized={source:row.source,verifiedAt:row.verifiedAt}
  for(const key of target.fields){
    if(row[key]===undefined)continue
    let value=row[key]
    if(kind==='schools'&&['lat','lng'].includes(key)){
      if((typeof value!=='number'&&typeof value!=='string')||String(value).trim()==='')return null
      value=Number(value)
      const [min,max]=key==='lat'?[21.5,32]:[24.5,37.5]
      if(!Number.isFinite(value)||value<min||value>max)return null
    }else if(kind==='services'&&key==='fees'||listFields.has(key)){
      if(typeof value==='string'){try{value=JSON.parse(value)}catch{return null}}
      if(!Array.isArray(value)||!value.length||value.length>35)return null
      if(key==='fees'){
        if(value.some(item=>!text(item?.label,120)||!text(item?.price,100)))return null
        value=value.map(item=>({label:item.label.trim(),price:item.price.trim()}))
      }else if(key==='stopTimes'){
        if(value.some(item=>!text(item?.station,120)||
          item.arrival&&!clock(item.arrival)||item.departure&&!clock(item.departure)))return null
        value=value.map(item=>({station:item.station.trim(),arrival:item.arrival||'',departure:item.departure||''}))
      }else if(value.some(item=>!text(item,250)))return null
      else value=value.map(item=>item.trim())
    }else{
      value=text(value,key==='a'||key==='note'?1600:450)
      if(!value||(['url','link'].includes(key)&&!isValidHttpsUrl(value)))return null
    }
    normalized[key]=value
  }
  if(target.required.some(key=>!normalized[key]))return null
  if(kind==='schools'&&(normalized.lat===undefined)!==(normalized.lng===undefined))return null
  if(kind==='transit'&&(!['train','bus','hub','metro'].includes(normalized.type)||!(normalized.no||normalized.hub||normalized.line||normalized.route)))return null
  if(kind==='transit'&&normalized.targetNo!==undefined){
    const matches=PUBLIC_BUSES.filter(item=>item.no===normalized.targetNo)
    if(normalized.type!=='bus'||!/^نقل جماعي (?:\d{1,4}|G[12])$/.test(normalized.targetNo)||normalized.no!==normalized.targetNo||matches.length!==1||!normalized.route||!/^\d{4}-\d{2}-\d{2}$/.test(normalized.sourceDocumentDate||''))return null
    const sourceDate=new Date(normalized.sourceDocumentDate)
    if(!Number.isFinite(+sourceDate)||sourceDate.toISOString().slice(0,10)!==normalized.sourceDocumentDate||+sourceDate>Date.now()||normalized.fare||normalized.price||normalized.dep||normalized.arr||normalized.stops||normalized.stopTimes)return null
  }
  if(normalized.stopTimes&&(normalized.type!=='train'||!normalized.no||!normalized.stops||
    normalized.stopTimes.length!==normalized.stops.length||
    normalized.stopTimes.some((stop,index)=>stop.station!==normalized.stops[index])||
    !normalized.stopTimes.some(stop=>stop.arrival||stop.departure)))return null
  if(normalized.stopTimes){
    normalized.scheduleSource=normalized.source
    normalized.scheduleVerifiedAt=normalized.verifiedAt
  }
  if(kind==='guides'&&normalized.type&&normalized.type!=='qa')return null
  if(kind==='guides')normalized.type='qa'
  const identity=[kind,(kind==='intercity'?[normalized.company,normalized.from,normalized.to,normalized.route].join('|'):normalized.name)||normalized.q||normalized.hub||normalized.no||normalized.line||normalized.route,normalized.gov||normalized.type||''].join('|').normalize('NFKC').replace(/\s+/g,' ').toLowerCase()
  if(row.id&&!isSafeId(row.id))return null
  const canonicalId='cat_'+createHash('sha256').update(identity).digest('hex').slice(0,24)
  // A route correction has one storage identity. Custom IDs could publish two
  // overrides for the same bus, which the customer reader correctly refuses.
  if(normalized.targetNo&&row.id&&row.id!==canonicalId)return null
  return { id:row.id||canonicalId, value:normalized }
}
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b))
export function compareCatalogRow(row,before,kind){
  if(!before)return 'new'
  if(row.targetNo&&typeof before.sourceDocumentDate==='string'&&before.sourceDocumentDate>row.sourceDocumentDate)return 'older'
  if(typeof before.verifiedAt==='string'&&before.verifiedAt>row.verifiedAt)return 'older'
  return Object.entries(row).every(([key,value])=>kind==='services'&&key==='fees'&&Array.isArray(before.fees)?equal(before.fees.map(fee=>({label:fee.label,price:String(fee.price)})),value.map(fee=>({label:fee.label,price:String(fee.price)}))):equal(before[key],value))?'same':'changed'
}

// A patch that touches only fees still has to clear the whole merged row, so a bundled row's own
// http link can fail a row the patch never sent. Name the field and where it came from instead of
// leaving the reviewer to infer it from a bare HTTPS message.
export function catalogRowFailure(kind,id,value,current,error){
  const message=String(error&&error.message||'').trim()||'تعذر فحص الصف.'
  if(kind!=='services'||Object.hasOwn(value||{},'link'))return message
  const saved=current||{},bundled=BUILTIN.find(row=>row.id===id)||{}
  const link=saved.link||bundled.link
  if(!link||isValidHttpsUrl(link))return message
  return message+' الحقل link مش في التعديل، وجاي من '+(saved.link?'التعديل السحابي المحفوظ':'الصف المدمج')+' ('+id+'): '+link
}

export function planCatalogRollback(batchId,batch,reads) {
  const writes=[]
  for(const [index,row] of batch.entries.entries()){
    const current=reads[index]
    const value=fromFsDoc(current||{})
    if(!current?.updateTime||value.catalogBatch!==batchId||value.updatedAt!==batch.reviewedAt||
        Object.entries(row.value).some(([key,field])=>!equal(value[key],field)))return null
    const revision={updateTime:current.updateTime}
    if(!row.revision){
      if(Object.keys(value).some(key=>!Object.hasOwn(row.value,key)&&!['catalogBatch','updatedAt'].includes(key)))return null
      writes.push({delete:current.name,currentDocument:revision})
    }else{
      const fields=Object.fromEntries([...Object.keys(row.value),'catalogBatch','updatedAt'].map(key=>[key,row.previous[key]]))
      writes.push(partialUpdateWrite(current.name,fields,revision))
    }
  }
  return writes
}

export async function handleCatalogImport(req,res){
  const {action,kind,batchId,rows}=req.body||{}
  const staff=await requireStaff(req,'catalog')
  if(!staff.ok)return res.status(staff.status).json({error:'تحتاج صلاحية إدارة الدليل.'})
  const fail=(status,error)=>res.status(status).json({error})
  if(!Object.hasOwn(SERVER_TYPES,kind))return fail(400,'نوع البيانات غير صالح.')
  if(['services','guides'].includes(kind)){
    const content=await requireStaff(req,kind==='services'?'services':'settings')
    if(!content.ok)return fail(content.status,'تحتاج صلاحية تعديل المحتوى كمان.')
  }
  const sa=getServiceAccount()
  if(!sa)return fail(503,'خدمة الاستيراد مش متاحة.')
  // Name the stage a failure happened at: without it a 503 here cannot be told apart from a
  // credential problem, a Firestore read refusal or a commit refusal (same reason as c102e4f on publish).
  let stage='token'
  try{
    const root=`projects/${sa.project_id}/databases/(default)/documents`,base='https://firestore.googleapis.com/v1/'+root
    const token=await getGoogleAccessToken(sa,['https://www.googleapis.com/auth/datastore'])
    let headers={Authorization:'Bearer '+token,'Content-Type':'application/json'}
    // A warm instance caches its access token for ~50 minutes. If Firestore refuses that token the whole
    // instance fails until it recycles, which is what a burst of identical 503s looked like: drop the
    // cached token and retry once with a fresh one before giving up.
    const refresh=async()=>{
      const fresh=await getGoogleAccessToken(sa,['https://www.googleapis.com/auth/datastore'],true)
      headers={Authorization:'Bearer '+fresh,'Content-Type':'application/json'}
    }
    const refused=status=>status===401||status===403
    const wait=ms=>new Promise(done=>setTimeout(done,ms))
    // A 429 here is the project's Firestore quota, not a bad row. Retrying at once spends another read
    // and comes back 429 again, so wait between attempts and keep the refusal named as quota.
    const send=async(path,init)=>{
      let result=await fetch(base+path,init)
      if(refused(result.status)){await refresh();result=await fetch(base+path,init)}
      for(const delay of [500,1500]){
        if(result.status!==429)break
        await wait(delay)
        result=await fetch(base+path,init)
      }
      if(result.status===429){const error=new Error('Firestore read HTTP 429');error.quota=true;throw error}
      return result
    }
    const read=async path=>{
      stage='read'
      const result=await send('/'+path,{headers})
      if(result.status===404)return null
      if(!result.ok)throw new Error('Firestore read HTTP '+result.status)
      return result.json()
    }
    // A preview used to spend one document read per row, so a 44-row file made 44 round trips before
    // anything was validated. Read the whole batch's before-state in one request instead.
    const readMany=async paths=>{
      stage='read'
      const docs=new Map()
      for(let offset=0;offset<paths.length;offset+=250){
        const chunk=paths.slice(offset,offset+250)
        const result=await send(':batchGet',{headers,method:'POST',body:JSON.stringify({documents:chunk.map(path=>root+'/'+path)})})
        if(!result.ok)throw new Error('Firestore batch read HTTP '+result.status)
        for(const item of await result.json()){
          const name=(item.found&&item.found.name)||item.missing||''
          // batchGet speaks resource names (projects/.../documents/x), not URLs, in both its request and its reply
          if(!name.startsWith(root+'/'))continue
          docs.set(name.slice(root.length+1),item.found?{name:item.found.name,updateTime:item.found.updateTime,fields:item.found.fields||{}}:null)
        }
      }
      return paths.map(path=>{if(!docs.has(path))throw new Error('Firestore batch read رد ناقص');return docs.get(path)})
    }
    const commit=async writes=>{
      stage='commit'
      const result=await send(':commit',{headers,method:'POST',body:JSON.stringify({writes})})
      return result.ok
    }
    const c=SERVER_TYPES[kind].collection
    const now=new Date().toISOString()
    if(action==='catalog_preview'){
      if(!Array.isArray(rows)||!rows.length||rows.length>25)return fail(400,'كل دفعة من 1 لحد 25 صف.')
      const ids=new Set()
      const checked=rows.map((raw,index)=>{
        const row=normalizeCatalogRow(kind,raw)
        if(!row)return {index,status:'invalid'}
        if(ids.has(row.id))return {index,id:row.id,status:'duplicate'}
        ids.add(row.id)
        return {index,...row}
      })
      const pending=checked.filter(row=>!row.status)
      const reads=await readMany(pending.map(row=>c+'/'+row.id))
      const saved=new Map(pending.map((row,index)=>[row.id,reads[index]]))
      const result=await Promise.all(checked.map(async row=>{
        if(row.status)return row
        const before=saved.get(row.id)
        const fields=before?fromFsDoc(before):null
        try{
          const bundledPrevious=kind==='transit'&&row.value.targetNo?PUBLIC_BUSES.find(item=>item.no===row.value.targetNo):undefined
          const status=bundledPrevious?.sourceDocumentDate>row.value.sourceDocumentDate?'older':compareCatalogRow(row.value,fields,kind)
          const value=['new','changed'].includes(status)?kind==='services'?catalogServiceValue(row.id,row.value,fields,now):kind==='schools'?catalogSchoolValue(row.id,row.value,fields):kind==='intercity'?catalogIntercityValue(row.value,fields):kind==='transit'&&row.value.type==='train'?catalogTrainValue(row.value,fields):kind==='guides'?catalogGuideValue(row.value,fields):kind==='transit'&&row.value.type==='bus'?catalogBusValue(row.value,fields):row.value:row.value
          const previous=Object.fromEntries([...Object.keys(value),'catalogBatch','updatedAt'].filter(key=>fields&&Object.hasOwn(fields,key)).map(key=>[key,fields[key]]))
          return {...row,value,status,previous,...(bundledPrevious?{bundledPrevious}:{}),revision:before?.updateTime||''}
        }catch(e){
          // One row that cannot be checked must not take the whole batch down with a bare 503.
          return {index:row.index,id:row.id,status:'invalid',error:catalogRowFailure(kind,row.id,row.value,fields,e)}
        }
      }))
      const entries=result.filter(row=>['new','changed'].includes(row.status))
      const id=randomUUID()
      if(entries.length&&!await commit([partialUpdateWrite(`${root}/catalogImports/${id}`,{kind,stage:'review',entries,actor:staff.email,at:now},{exists:false})]))return fail(409,'تعذر حفظ مسودة المراجعة.')
      return res.status(200).json({ok:true,batchId:entries.length?id:'',rows:result,...(entries.length?{review:{kind,stage:'review',entries,at:now}}:{})})
    }
    if(!isSafeId(batchId))return fail(400,'معرّف الدفعة غلط.')
    const raw=await read('catalogImports/'+batchId)
    const batch=fromFsDoc(raw||{})
    if(!raw||batch.kind!==kind)return fail(404,'دفعة الاستيراد مش موجودة.')
    if(!matchesCatalogReview(batch,req.body.expectedReview))return fail(409,'دفعة المراجعة اتغيّرت أو نسخة المراجعة ناقصة. ألغِ القرار وحدّث الدفعات وراجعها من جديد.')
    const state={updateTime:raw.updateTime}
    const audit=outcome=>partialUpdateWrite(`${root}/auditLog/${randomUUID()}`,{action:'catalog_'+outcome,detail:kind+' '+batchId,by:staff.email,ts:now},{exists:false})
    if(action==='catalog_publish'||action==='catalog_reject'){
      if(batch.stage!=='review')return fail(409,'الدفعة دي اتراجعت قبل كده.')
      const selected=new Set(Array.isArray(req.body.selected)?req.body.selected:[])
      if(action==='catalog_publish'&&(!Array.isArray(req.body.selected)||selected.size!==req.body.selected.length||[...selected].some(id=>!batch.entries.some(row=>row.id===id))))return fail(400,'اختيار الصفوف غير متوافق مع الدفعة اللي اتراجعت.')
      const entries=batch.entries.filter(row=>selected.has(row.id))
      const publish=action==='catalog_publish'
      if(publish&&!entries.length)return fail(400,'اختار الصفوف المقبولة الأول.')
      const writes=publish?entries.map(row=>partialUpdateWrite(`${root}/${c}/${row.id}`,{...row.value,catalogBatch:batchId,updatedAt:now},row.revision?{updateTime:row.revision}:{exists:false})):[]
      const stage=publish?'published':'rejected'
      writes.push(partialUpdateWrite(raw.name,{stage,entries:publish?entries:batch.entries,reviewedBy:staff.email,reviewedAt:now},state),audit(stage))
      return await commit(writes)?res.status(200).json({ok:true,count:publish?entries.length:0}):fail(409,'البيانات اتغيرت. اعمل معاينة جديدة قبل النشر.')
    }
    if(action==='catalog_rollback'){
      if(batch.stage!=='published')return fail(409,'الدفعة مش في حالة تسمح بالتراجع.')
      const reads=await Promise.all(batch.entries.map(row=>read(c+'/'+row.id)))
      const writes=planCatalogRollback(batchId,batch,reads)
      if(!writes)return fail(409,'فيه سجلات اتعدلت بعد النشر. التراجع ما اتنفذش.')
      writes.push(partialUpdateWrite(raw.name,{stage:'rolled_back',rolledBackAt:now},state),audit('rolled_back'))
      return await commit(writes)?res.status(200).json({ok:true,count:batch.entries.length}):fail(409,'التراجع ما اتأكدش. حدّث البيانات.')
    }
    return fail(400,'العملية غير معروفة.')
  }catch(e){
    // A quota refusal is not a bad batch: name it so nobody reads it as a row or code problem.
    if(e&&e.quota)return fail(429,'قراءات فايرستور وصلت لحد الحصة (429). مفيش حاجة اتحفظت. استنى شوية وجرب تاني، أو قسّم الملف لدفعات أصغر.')
    return fail(503,'تعذر حفظ أو تحميل دفعة الدليل. ['+stage+(e&&e.message?': '+String(e.message).slice(0,120):'')+']')
  }
}
