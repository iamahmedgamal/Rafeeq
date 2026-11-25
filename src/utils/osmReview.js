const DATASET='egypt-osm-government-node-review'
const SOURCE='https://download.geofabrik.de/africa/egypt.html'
const LICENSE='https://www.openstreetmap.org/copyright'
const TAGS=new Set(['name','name:ar','name:en','government','addr:city','addr:street','addr:housenumber','opening_hours','website','contact:website'])
export function validateOsmReviewSnapshot(input){
 if(!input||Object.keys(input).some(k=>!['schemaVersion','dataset','source','license','attribution','inputSha256','snapshotTimestamp','scope','excludedPolygons','unnamedNodes','items'].includes(k))||input.schemaVersion!==1||input.dataset!==DATASET||input.source!==SOURCE||input.license!==LICENSE||input.attribution!=='© OpenStreetMap contributors, ODbL 1.0'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(input.snapshotTimestamp)||!Number.isFinite(Date.parse(input.snapshotTimestamp))||!/^[a-f0-9]{64}$/.test(input.inputSha256)||!Array.isArray(input.items)||input.items.length>10000)throw Error('Unsupported OSM review snapshot')
 const ids=new Set()
 for(const row of input.items){
  if(!row||Object.keys(row).some(k=>!['sourceId','elementType','elementId','sourceVersion','sourceTimestamp','latitude','longitude','tags','verification','sourceUrl'].includes(k))||row.elementType!=='node'||!/^\d+$/.test(row.elementId)||row.sourceId!=='osm:node:'+row.elementId||row.sourceUrl!=='https://www.openstreetmap.org/node/'+row.elementId||row.verification!=='community_unverified'||!Number.isInteger(row.sourceVersion)||row.sourceVersion<1||!Number.isFinite(Date.parse(row.sourceTimestamp))||!Number.isFinite(row.latitude)||!Number.isFinite(row.longitude)||row.latitude<21.5||row.latitude>32||row.longitude<24.5||row.longitude>37.5||ids.has(row.sourceId)||!row.tags||typeof row.tags!=='object'||Array.isArray(row.tags)||Object.entries(row.tags).some(([key,value])=>!TAGS.has(key)||typeof value!=='string'||value.length>1000)||!['name','name:ar','name:en'].some(k=>row.tags[k]))throw Error('Malformed OSM review candidate')
  ids.add(row.sourceId)
 }
 return input
}
const projected=row=>({latitude:row.latitude,longitude:row.longitude,tags:Object.fromEntries(Object.entries(row.tags).sort(([a],[b])=>a.localeCompare(b)))})
export function compareOsmReviewSnapshots(previous,current){
 validateOsmReviewSnapshot(current);if(previous)validateOsmReviewSnapshot(previous)
 if(previous&&Date.parse(previous.snapshotTimestamp)>=Date.parse(current.snapshotTimestamp))throw Error('A strictly newer source snapshot is required')
 const before=new Map((previous?.items||[]).map(row=>[row.sourceId,row])),now=new Map(current.items.map(row=>[row.sourceId,row]))
 const changes=[]
 for(const row of current.items){
  const old=before.get(row.sourceId)
  if(!old){changes.push({sourceId:row.sourceId,kind:previous?'new_source_candidate':'baseline_candidate',after:row});continue}
  if(row.sourceVersion<old.sourceVersion)throw Error('Source version moved backward')
  const a=projected(old),b=projected(row),fields=['latitude','longitude',...new Set([...Object.keys(a.tags),...Object.keys(b.tags)])].filter(key=>JSON.stringify(key in a?a[key]:a.tags[key])!==JSON.stringify(key in b?b[key]:b.tags[key]))
  if(fields.length){if(row.sourceVersion===old.sourceVersion)throw Error('Changed source content without a new source version');changes.push({sourceId:row.sourceId,kind:'source_changed',fields,before:old,after:row})}
 }
 for(const [sourceId,row]of before)if(!now.has(sourceId))changes.push({sourceId,kind:'not_in_current_scope',before:row})
 return {schemaVersion:1,dataset:DATASET,source:SOURCE,license:LICENSE,attribution:current.attribution,previousTimestamp:previous?.snapshotTimestamp||null,currentTimestamp:current.snapshotTimestamp,inputSha256:current.inputSha256,comparisonKey:(previous?.inputSha256||'baseline')+':'+current.inputSha256,summary:{previousCount:before.size,currentCount:now.size,changes:changes.length},warning:'Internal review only. OSM is community data, not official verification. New candidates are not proven new offices; absence can mean retagging, scope changes or data loss, not closure. No Rafeeq identity match, write, price import or publication.',changes}
}
