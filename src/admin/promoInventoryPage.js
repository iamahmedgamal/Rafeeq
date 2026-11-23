export function promoInventoryPage(snapshot,size){
 const page=snapshot.docs.slice(0,size)
 return {rows:page.map(item=>({...item.data(),id:item.id})),next:snapshot.docs.length>size?page.at(-1):null}
}
export function appendPromoInventory(previous,incoming){
 const rows=new Map(previous.map(row=>[row.id,row]))
 for(const row of incoming)rows.set(row.id,row)
 return [...rows.values()]
}
