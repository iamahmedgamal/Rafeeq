export function catalogRecordId(value){const raw=String(value??'');const id=raw.trim();if(/[\u0000-\u001f\u007f]/.test(raw)||!id||new TextEncoder().encode(id).length>1500||id==='.'||id==='..'||id.includes('/')||/[\u0000-\u001f\u007f]/.test(id))throw Error('اكتب هوية سجل واحدة، مش رابط أو مسار.');return id}
export function catalogText(...values){return values.find(v=>typeof v==='string'&&v.trim()||typeof v==='number'&&Number.isFinite(v))??''}
export function catalogLookupEditable(data,collectionName){
 if(!data||typeof data!=='object'||Array.isArray(data))return false
 if(collectionName==='familyGuides')return (data.type==null||data.type==='qa')&&typeof data.q==='string'&&typeof data.a==='string'&&(data.age==null||typeof data.age==='string')&&(data.contentEdit==null||typeof data.contentEdit==='object'&&!Array.isArray(data.contentEdit)&&['sourceUrl','sourceDate'].every(k=>data.contentEdit[k]==null||typeof data.contentEdit[k]==='string'))
 const common=['name','type','route','line','no','hub','company','area','gov']
 const fields=collectionName==='schoolsCatalog'?['name','type','gov','area','address','phone','url','fees']:collectionName==='intercityData'?['company','route','from','to','schedule','duration','url','source']:['trainClass','line','dep','arr','no','hub','city','route','note']
 if([...common,...fields].some(k=>data[k]!=null&&typeof data[k]!=='string'))return false
 for(const key of ['schoolEdit','contentEdit']){const meta=data[key];if(meta!=null&&(typeof meta!=='object'||Array.isArray(meta)||['sourceUrl','sourceDate'].some(k=>meta[k]!=null&&typeof meta[k]!=='string')))return false}
 if(collectionName==='schoolsCatalog')return !data.items
 if(collectionName==='intercityData')return true
 if(data.type==='train')return Array.isArray(data.stops)&&data.stops.length>=2&&data.stops.every(v=>typeof v==='string')
 if(data.type==='hub'){const routes=data.routes??data.lines;return typeof data.hub==='string'&&Array.isArray(routes)&&routes.every(v=>typeof v==='string')}
 return data.type==='bus'&&typeof data.no==='string'&&typeof data.route==='string'
}
