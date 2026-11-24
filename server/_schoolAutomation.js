// Exact-identity comparison only. Never infer a matching school from similar names.
export const SCHOOL_REVIEW_FIELDS=['name','type','gov','area','address','phone','url','fees']
export const SCHOOL_REVIEW_LIMIT=80
export function reviewSchoolSample(imported,current){
 if(!Array.isArray(imported)||imported.length>1000||imported.some(row=>!row||typeof row!=='object'||Array.isArray(row)))throw Error('Unsupported imported school snapshot')
 const byId=new Map(),ambiguous=new Set()
 for(const row of imported){const id=typeof row.id==='string'?row.id:'';if(!id)continue;if(byId.has(id))ambiguous.add(id);else byId.set(id,row)}
 const candidates=[];let matched=0,unchanged=0,unmatched=0,ambiguousCount=0,unsupported=0
 for(const row of current){
  if(row.id==='egyptschools_info'||Array.isArray(row.items))continue
  const other=byId.get(row.id)
  if(!other){unmatched++;continue}
  if(ambiguous.has(row.id)){ambiguousCount++;continue}
  matched++
  const fields=SCHOOL_REVIEW_FIELDS.filter(key=>row[key]!=null&&other[key]!=null&&String(row[key]).trim()!==String(other[key]).trim())
  if(SCHOOL_REVIEW_FIELDS.some(key=>[row[key],other[key]].some(value=>value!=null&&!['string','number'].includes(typeof value)))){unsupported++;continue}
  if(fields.length)candidates.push({schoolId:row.id,fields});else unchanged++
 }
 return {candidates:candidates.slice(0,40),summary:{importedSnapshotCount:imported.length,managedSampleCount:current.length,matched,unchanged,unmatched,ambiguousCount,unsupported,candidateCount:candidates.length,candidatesShown:Math.min(candidates.length,40),note:'مقارنة يدوية لهويات مطابقة فقط بين آخر نسخة مصدر محفوظة وعينة80 سجل سحابي. لا تجلب بيانات جديدة، ولا تربط الأسماء المتشابهة، ولا تنشر أو تغير المدرسة أو المصروفات. غياب هوية مشتركة مش دليل إن المدرسة جديدة. راجع المصادر والتواريخ قبل القرار.'}}
}
