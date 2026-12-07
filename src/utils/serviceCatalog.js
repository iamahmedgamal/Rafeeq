import {REMOVED_SERVICES} from '../data/servicesRemoved.js'
// A retired id has to stay retired. This merge appends any remote document whose id the built-in list does
// not have, so a single stray document under a retired id puts the page back in the app and undoes the
// removal. servicesRemoved.js is the list of those ids, and both merge paths come through here.
const RETIRED_IDS=new Set(REMOVED_SERVICES.map(row=>row&&row.id).filter(Boolean))
export const isRetiredService=id=>RETIRED_IDS.has(id)
// Empty confirmed remote data restores the built-in catalog too. Null/unavailable
// data is not a deletion signal. Remote IDs are preserved for documents/checklists.
export function mergeServiceCatalog(builtin,remote){
 if(!Array.isArray(remote))return null
 const live=remote.filter(row=>row&&!RETIRED_IDS.has(row.id))
 const byId=new Map(live.map(row=>[row.id,row]))
 return [...builtin.map(row=>({...row,...(byId.get(row.id)||{})})),...live.filter(row=>!builtin.some(base=>base.id===row.id))]
}
// Which fields a dashboard record actually carries, per service. The merged row cannot answer this: it holds the
// built-in value for every field the dashboard never set, and that must not read as a dashboard choice.
export function remoteServiceFields(remote){
 const out={}
 for(const row of Array.isArray(remote)?remote:[])if(row&&typeof row.id==='string'&&row.id&&!RETIRED_IDS.has(row.id))out[row.id]=Object.keys(row).filter(key=>key!=='id')
 return out
}
