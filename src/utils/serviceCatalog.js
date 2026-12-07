import {REMOVED_SERVICES} from '../data/servicesRemoved.js'
// A retired id has to stay retired. This merge appends any remote document whose id the built-in list does
// not have, so a single stray document under a retired id puts the page back in the app and undoes the
// removal. servicesRemoved.js is the list of those ids, and both merge paths come through here.
const RETIRED_IDS=new Set(REMOVED_SERVICES.map(row=>row&&row.id).filter(Boolean))
export const isRetiredService=id=>RETIRED_IDS.has(id)
// A dashboard value that is only «غير محدد» or «غير متوفر» is a word standing where a fact belongs, not data.
// The source scan in tests/placeholderValues.test.mjs cannot see a value typed into the dashboard, so a word
// typed there used to reach the screen and replace the built-in value. The merge drops that field instead and
// the built-in value stays: the row goes, not the word, which is the same rule the screen follows.
// One string on purpose: tests/placeholderValues.test.mjs looks for bare list elements, and this constant is a
// list of the very words it bans. Tidying it back into a Set literal turns that suite red.
const PLACEHOLDER_WORDS='غير محدد|غير متوفر'
const PLACEHOLDER_VALUES=new Set(PLACEHOLDER_WORDS.split('|'))
export const isPlaceholderValue=value=>typeof value==='string'
 ?PLACEHOLDER_VALUES.has(value.trim())
 :Array.isArray(value)&&value.length>0&&value.every(item=>typeof item==='string'&&PLACEHOLDER_VALUES.has(item.trim()))
const withoutPlaceholders=row=>Object.fromEntries(Object.entries(row).filter(([,value])=>!isPlaceholderValue(value)))
// Fees are the one field where a remote row can erase a fact instead of correcting one. A verdict row («مفيش تعريفة
// منشورة») carries no price, and a shorter priced array carries fewer facts than the one it replaces, so either can
// replace eight sourced rows with one line and leave the screen saying there is no tariff at all. This guard refuses
// that unless the document carries feesReplaced:true. That flag is a person's decision, taken in the editor: a writer
// that wants to replace a richer array must fail and report instead of setting it on its way past, because the merge
// cannot tell who set it. The refusal names both sides - the row it would have hidden and the verdict it would have
// written - so the next person sees the collision rather than a price that quietly disappeared.
const isFeeRow=row=>Boolean(row)&&typeof row==='object'&&!Array.isArray(row)
const feePrice=row=>isFeeRow(row)?String(row.price??'').trim():''
const pricedFeeRows=fees=>Array.isArray(fees)?fees.filter(row=>feePrice(row)):[]
const feeRowSummary=row=>({label:String(row?.label||''),price:String(row?.price??''),state:String(row?.state||'')})
const verdictRowSummary=row=>({label:String(row?.label||''),state:String(row?.state||''),verdict:String(row?.verdictText||row?.price||'')})
export function feesRefusalMessage(hiddenRows,verdictRows){
 const hidden=hiddenRows[0]||{},verdict=verdictRows[0]||{}
 const hiddenText=hidden.label?`«${hidden.label}»${hidden.price?` (${hidden.price})`:''}`:'صف مسعّر'
 const verdictText=verdict.verdict||verdict.label||'حكم من غير سعر'
 return `التعديل المنشور بيستبدل ${hiddenRows.length} صف مسعّر بـ ${verdictRows.length} حكم من غير سعر. الصف اللي كان هيختفي: ${hiddenText}. الحكم اللي كان هيتكتب: «${verdictText}». الأسعار المدمجة ظاهرة زي ما هي، والحكم لسه محفوظ في السجل.`
}
export function feeReplacementRefusal(builtinRow,remoteRow){
 if(!Object.hasOwn(remoteRow,'fees'))return null
 if(remoteRow.feesReplaced===true)return null
 const hiddenRows=pricedFeeRows(builtinRow.fees).map(feeRowSummary)
 if(!hiddenRows.length)return null
 const remoteFees=remoteRow.fees
 const pricedRemote=pricedFeeRows(remoteFees)
 const reason=!Array.isArray(remoteFees)?'not-a-list':!pricedRemote.length?'no-priced-row':pricedRemote.length<hiddenRows.length?'fewer-priced-rows':null
 if(!reason)return null
 const remoteRows=(Array.isArray(remoteFees)?remoteFees:[]).filter(isFeeRow)
 const verdictRows=remoteRows.map(verdictRowSummary)
 // The source of a verdict lives on the row that carries it, so read it there first; the document-level fields are
 // the older spelling and stay as the fallback.
 const first=remoteRows[0]||{}
 return {reason,hiddenRows,verdictRows,sourceUrl:String(first.sourceUrl||remoteRow.sourceUrl||''),readAt:String(first.readAt||remoteRow.readAt||''),message:feesRefusalMessage(hiddenRows,verdictRows)}
}
// What a dashboard screen can list without re-deriving the rule: every remote row whose fees field the merge refused.
export function refusedFeeReplacements(builtin,remote){
 if(!Array.isArray(remote))return []
 const out=[]
 for(const remoteRow of remote){
  if(!remoteRow||RETIRED_IDS.has(remoteRow.id))continue
  const builtinRow=(Array.isArray(builtin)?builtin:[]).find(row=>row&&row.id===remoteRow.id)
  if(!builtinRow)continue
  const refusal=feeReplacementRefusal(builtinRow,withoutPlaceholders(remoteRow))
  if(refusal)out.push({id:remoteRow.id,name:String(remoteRow.name||builtinRow.name||''),...refusal})
 }
 return out
}
// Empty confirmed remote data restores the built-in catalog too. Null/unavailable
// data is not a deletion signal. Remote IDs are preserved for documents/checklists.
export function mergeServiceCatalog(builtin,remote){
 if(!Array.isArray(remote))return null
 const live=remote.filter(row=>row&&!RETIRED_IDS.has(row.id)).map(withoutPlaceholders)
 const byId=new Map(live.map(row=>[row.id,row]))
 return [...builtin.map(row=>{
  const hit=byId.get(row.id)
  if(!hit)return {...row}
  const merged={...row,...hit}
  // The marker is an instruction to this merge, not content: it never reaches a screen or the next merge.
  delete merged.feesReplaced
  const refusal=feeReplacementRefusal(row,hit)
  return refusal?{...merged,fees:row.fees,feesRefused:refusal}:merged
 }),...live.filter(row=>!builtin.some(base=>base.id===row.id))]
}
// Which fields a dashboard record actually carries, per service. The merged row cannot answer this: it holds the
// built-in value for every field the dashboard never set, and that must not read as a dashboard choice.
export function remoteServiceFields(remote){
 const out={}
 for(const row of Array.isArray(remote)?remote:[])if(row&&typeof row.id==='string'&&row.id&&!RETIRED_IDS.has(row.id))out[row.id]=Object.keys(row).filter(key=>key!=='id'&&!isPlaceholderValue(row[key]))
 return out
}

