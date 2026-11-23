// Empty confirmed remote data restores the built-in catalog too. Null/unavailable
// data is not a deletion signal. Remote IDs are preserved for documents/checklists.
export function mergeServiceCatalog(builtin,remote){
 if(!Array.isArray(remote))return null
 const byId=new Map(remote.map(row=>[row.id,row]))
 return [...builtin.map(row=>({...row,...(byId.get(row.id)||{})})),...remote.filter(row=>!builtin.some(base=>base.id===row.id))]
}
