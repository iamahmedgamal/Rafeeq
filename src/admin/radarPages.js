export const RADAR_LISTS={radarChanges:{sort:'detectedAt',size:40,label:'التغييرات'},radarQueue:{sort:'createdAt',size:80,label:'طابور المراجعة'},serviceVersions:{sort:'archivedAt',size:20,label:'النسخ السابقة'}}
export function mergeRadarPage(previous,next,append){return append?[...new Map([...previous,...next].map(row=>[row.id,row])).values()]:next}
export function radarPageResult(documents,size){const page=documents.slice(0,size);return{rows:page.map(row=>({...row.data(),id:row.id})),cursor:page.at(-1)||null,more:documents.length>size}}
