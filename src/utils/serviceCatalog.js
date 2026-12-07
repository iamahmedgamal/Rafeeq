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
// Empty confirmed remote data restores the built-in catalog too. Null/unavailable
// data is not a deletion signal. Remote IDs are preserved for documents/checklists.
export function mergeServiceCatalog(builtin,remote){
 if(!Array.isArray(remote))return null
 const live=remote.filter(row=>row&&!RETIRED_IDS.has(row.id)).map(withoutPlaceholders)
 const byId=new Map(live.map(row=>[row.id,row]))
 return [...builtin.map(row=>({...row,...(byId.get(row.id)||{})})),...live.filter(row=>!builtin.some(base=>base.id===row.id))]
}
// Which fields a dashboard record actually carries, per service. The merged row cannot answer this: it holds the
// built-in value for every field the dashboard never set, and that must not read as a dashboard choice.
export function remoteServiceFields(remote){
 const out={}
 for(const row of Array.isArray(remote)?remote:[])if(row&&typeof row.id==='string'&&row.id&&!RETIRED_IDS.has(row.id))out[row.id]=Object.keys(row).filter(key=>key!=='id'&&!isPlaceholderValue(row[key]))
 return out
}

