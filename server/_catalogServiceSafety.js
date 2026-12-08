import {BUILTIN} from '../src/data/services.js'
import {serviceDraft,serviceForm} from '../src/admin/serviceEditor.js'

// Imported text is a manual entry. It must not inherit field checks or checklist
// identities from different text. Derive the same safety metadata as typed edits.
export function catalogServiceValue(id,value,current,now){
 const baseline={...(BUILTIN.find(row=>row.id===id)||{}),...(current||{})}
 const next={...baseline,...value,contentEdit:{source:value.source}}
 const draft=serviceDraft(serviceForm(next),baseline,now)
 if(!draft)return value
 return {...value,...(value.fees?{fees:draft.patch.fees}:{}),...(value.docs?{documentKeys:draft.patch.documentKeys||baseline.documentKeys||value.docs.map((_,index)=>String(index))}:{}),checkedFields:draft.patch.checkedFields,unresolvedFields:draft.patch.unresolvedFields,contentEdit:draft.patch.contentEdit}
}
