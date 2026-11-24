// Public heads omit private drafts. Never rebuild a studio from a truncated head.
export async function resolveStudioSnapshot(head,versions,readVersion,normalize){
 if(!head)return null
 const version=head.version||''
 const archived=version?(versions.find(row=>row.id===version)?.value??await readVersion(version)):head
 const normalized=normalize(archived)
 if(!normalized)throw Error('Current studio archive is unavailable or invalid')
 return normalized
}
