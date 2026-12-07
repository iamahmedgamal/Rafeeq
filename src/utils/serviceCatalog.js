// Empty confirmed remote data restores the built-in catalog too. Null/unavailable
// data is not a deletion signal. Remote IDs are preserved for documents/checklists.
export function mergeServiceCatalog(builtin,remote){
 if(!Array.isArray(remote))return null
 const byId=new Map(remote.map(row=>[row.id,row]))
 return [...builtin.map(row=>({...row,...(byId.get(row.id)||{})})),...remote.filter(row=>!builtin.some(base=>base.id===row.id))]
}
// Which fields a dashboard record actually carries, per service. The merged row cannot answer this: it holds the
// built-in value for every field the dashboard never set, and that must not read as a dashboard choice.
export function remoteServiceFields(remote){
 const out={}
 for(const row of Array.isArray(remote)?remote:[])if(row&&typeof row.id==='string'&&row.id)out[row.id]=Object.keys(row).filter(key=>key!=='id')
 return out
}
