import fs from 'fs'
const verified=JSON.parse(fs.readFileSync('/tmp/verified.json','utf8'))
const AR=/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g
const norm=s=>String(s||'').normalize('NFKC').replace(AR,'').replace(/[\u0623\u0625\u0622\u0671]/g,'ا').replace(/\u0649/g,'ي').replace(/\u0626/g,'ي').replace(/\u0624/g,'و').replace(/\u0629/g,'ه').toLowerCase().replace(/[^\w\u0600-\u06ff]+/g,' ').replace(/\s+/g,' ').trim()
const byName=new Map()
for(const v of verified){const k=norm(v.name);if(!byName.has(k))byName.set(k,[]);byName.get(k).push(v)}
const CAT=(q,src)=>q==='none'?'missing':(src==='community'?'community':(q==='exact'?'official':'approximate'))
const {SCHOOLS}=await import('../src/data/schools.js')
const {PLACES_BY_SERVICE}=await import('../src/data/places.js')
const {OFFICES_DIRECTORY}=await import('../src/data/officesDirectory.js')
const appRows=[]
for(const s of SCHOOLS) appRows.push({kind:'school',id:s.id,name:s.name,has:!!(s.lat&&s.lng)})
const seen=new Set()
for(const list of Object.values(PLACES_BY_SERVICE)) for(const p of list){if(!p||!p.id||seen.has(p.id))continue;seen.add(p.id);appRows.push({kind:'place',id:p.id,name:p.name,has:!!(p.lat&&p.lng)})}
for(const o of OFFICES_DIRECTORY) appRows.push({kind:'office',id:o.id,name:o.name,has:!!(o.lat&&o.lng)})
console.log('app rows',appRows.length,{schools:SCHOOLS.length,places:seen.size,offices:OFFICES_DIRECTORY.length})
const out={};const stat={school:{m:0,u:0},place:{m:0,u:0},office:{m:0,u:0}};let withCoords=0
for(const r of appRows){
  const hit=(byName.get(norm(r.name))||[])
  if(hit.length!==1){stat[r.kind].u++;continue}
  const v=hit[0]
  out[r.id]={q:v.q,c:v.c||CAT(v.q,'')}
  stat[r.kind].m++
  if(r.has)withCoords++
}
console.log('matched',JSON.stringify(stat),'matched rows that already have coordinates in the app:',withCoords)
const lines=Object.entries(out).map(([id,v])=>`  ${JSON.stringify(id)}: {q:${JSON.stringify(v.q)}, c:${JSON.stringify(v.c)}},`)
fs.writeFileSync(new URL('../src/data/coordQualityOverrides.js',import.meta.url),
`// درجة دقة الإحداثي لكل صف في داتا التطبيق، مولّدة من الملف المتحقق (6,709 صف).
// المصدر: rafeeq-coordinates-FINAL-es9.csv — عمودا coord_quality وcategory، مطابقة بالاسم بعد التطبيع.
// الصفوف اللي مش موجودة هنا بتفضل على القاعدة المشتقة في src/utils/coordQuality.js.
export const COORD_QUALITY_OVERRIDES = {
${lines.join('\n')}
}
export const COORD_QUALITY_META = {source:'rafeeq-coordinates-FINAL-es9.csv', rows:${Object.keys(out).length}, generatedAt:'2026-12-15'}
`)
console.log('wrote src/data/coordQualityOverrides.js with',Object.keys(out).length,'rows')
