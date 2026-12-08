// Later server pages may overlap earlier pages or a bundled search fallback.
// Keep one record per exact ID/GTIN, with the later server record taking priority.
export function mergeProductPages(previous,incoming){
 const seen=new Set(),rows=[]
 for(const row of [...previous,...incoming].reverse()){
  const keys=[row.id,row.gtin].filter(Boolean)
  if(keys.some(key=>seen.has(key)))continue
  keys.forEach(key=>seen.add(key));rows.push(row)
 }
 return rows.reverse()
}
