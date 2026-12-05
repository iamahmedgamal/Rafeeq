import { serviceReviewStatus } from './serviceReviewStatus.js'
import { isValidHttpsUrl } from '../utils/dataValidation.js'
export const EMPTY_SERVICE_FORM={name:'',online:'',docs:'',steps:'',fees:'',link:'',note:'',source:''}
export const validServiceEditorRow=row=>!row||typeof row==='object'&&!Array.isArray(row)&&['docs','steps','fees'].every(key=>row[key]===undefined||Array.isArray(row[key])&&(key==='fees'?row[key].every(f=>f&&typeof f==='object'&&typeof f.label==='string'&&['string','number'].includes(typeof f.price)):row[key].every(v=>typeof v==='string')))&&(row.documentKeys===undefined||Array.isArray(row.documentKeys)&&row.documentKeys.every(k=>typeof k==='string'))&&['name','online','link','source','note'].every(key=>row[key]===undefined||typeof row[key]==='string')
export const serviceForm=row=>Object.fromEntries(Object.keys(EMPTY_SERVICE_FORM).map(key=>[key,key==='fees'?(row?.fees||[]).map(f=>`${f.label}:${f.price}`).join('\n'):['docs','steps'].includes(key)?(row?.[key]||[]).join('\n'):key==='source'?row?.contentEdit?.source||row?.source||'':row?.[key]||'']))
// Firestore returns map fields in a different order from one read to the next (a plain read and a transaction read
// of the same unchanged doc differ), so compare with sorted keys. Arrays keep their order.
const stable=value=>JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item)
export const sameService=(a,b)=>stable(a)===stable(b)
export function serviceDraft(form,baseline=null,now=new Date().toISOString()){
 if(!validServiceEditorRow(baseline))throw Error('السجل القديم فيه بيانات غير مدعومة. الحفظ مقفول بدل فقدها.')
 const value=Object.fromEntries(Object.keys(EMPTY_SERVICE_FORM).map(key=>[key,String(form[key]??'').trim()]))
 if(!value.name||!value.source||value.name.length>300||value.source.length>600||value.note.length>2000||value.online.length>2000)throw Error('اكتب اسم الخدمة ومصدرها، وراجع طول النصوص.')
 if(value.link&&!isValidHttpsUrl(value.link))throw Error('الرابط لازم يبقى HTTPS صح، أو سيبه فاضي.')
 const lines=text=>text.split('\n').map(v=>v.trim()).filter(Boolean)
 const docs=lines(value.docs),steps=lines(value.steps),feeLines=lines(value.fees)
 if([...docs,...steps,...feeLines].some(v=>v.length>1000)||Math.max(docs.length,steps.length,feeLines.length)>60)throw Error('كل قائمة لحد60سطر، والسطر لحد1000حرف.')
 const fees=feeLines.map((line,index)=>{const split=line.indexOf(':');if(split<1||!line.slice(split+1).trim())throw Error('كل رسم لازم يكون البند:السعر، من غير سطر ناقص.')
 const label=line.slice(0,split).trim(),price=line.slice(split+1).trim(),old=baseline?.fees?.[index]
 return old&&old.label===label&&String(old.price)===price?{...old}:{...(old?.label===label?old:{}),label,price,state:'unconfirmed'} })
 const patch={...value,docs,steps,fees},changed=Object.keys(patch).filter(k=>!sameService(patch[k],k==='source'?(baseline?.contentEdit?.source||baseline?.source||''):baseline?.[k]??(['docs','steps','fees'].includes(k)?[]:'')))
 if(baseline)delete patch.source
 if(changed.includes('docs'))patch.documentKeys=serviceDocumentKeys(baseline,docs)
 if(!changed.length)return null
 const scopes={fees:['fees','current-tariff'],docs:['docs','general-passport-documents','renewal-specific-documents','in-person-docs','online-docs'],steps:['steps','notary-steps','online-process','in-person-route'],online:['online','online-conditions','online-copy-conditions'],link:['online'],name:[],source:[],note:[]}
 // A broad form edit cannot claim to verify any previously scoped content. Preserve
 // old provenance but invalidate its scope, including specialized field labels.
 const oldChecked=Array.isArray(baseline?.checkedFields)?baseline.checkedFields:[]
 const substantive=changed.length>0
 const invalidated=substantive?oldChecked:[]
 patch.checkedFields=substantive?[]:oldChecked
 patch.unresolvedFields=[...new Set([...(Array.isArray(baseline?.unresolvedFields)?baseline.unresolvedFields:[]),...invalidated,...changed.flatMap(k=>scopes[k]||[])])]
 patch.contentEdit={recordedAt:now,source:value.source,verification:'unconfirmed',fields:changed}
 return {patch,changed}
}

export function serviceDocumentKeys(baseline,nextDocs){
 const old=baseline?.docs||[],used=new Set(),oldKeys=baseline?.documentKeys||[]
 return nextDocs.map(text=>{const index=old.findIndex((entry,i)=>entry===text&&!used.has(i));if(index>=0){used.add(index);return oldKeys[index]??String(index)}
 // New item identities never reuse legacy index keys or another current item.
 return 'doc-'+globalThis.crypto.randomUUID()
 })
}

// Preserve absence separately from effective display. A bundled row is not a
// remote document until its reviewed transaction creates that single override.
export function serviceEditorCatalog(builtin,remote){
 const byId=new Map(remote.map(row=>[row.id,row.data]))
 return [...builtin.map(row=>({id:row.id,data:byId.get(row.id)??null,effective:{...row,...(byId.get(row.id)||{})}})),...remote.filter(row=>!builtin.some(base=>base.id===row.id)).map(row=>({...row,effective:{...row.data}}))]
}
export function filterServiceEditorRows(rows,search='',scope='all'){
 const normalize=value=>String(value).normalize('NFKD').replace(/[\u064b-\u065f\u0670]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').toLowerCase().trim()
 const needle=normalize(search)
 return rows.filter(row=>(scope==='all'||(scope==='remote'?row.data!==null:row.data===null))&&normalize(row.id+' '+row.effective.name).includes(needle))
}

// Oldest-checked first: services never checked (days 9999) lead, so the sweep targets the stale ones.
export function sortServiceEditorRows(rows,order='default',now=Date.now()){
 if(order!=='oldest')return rows
 return [...rows].map((row,i)=>({row,i,days:serviceReviewStatus(row.effective,now).days})).sort((a,b)=>b.days-a.days||a.i-b.i).map(x=>x.row)
}
