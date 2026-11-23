export const db={}
window.__schoolMode='failed';window.__schoolCalls={bulk:0,managed:0};window.__schoolResolvers=[]
export const collection=(db,name)=>({name})
export const doc=(db,name,id)=>({name,id})
export const orderBy=field=>({field})
export const limit=n=>({limit:n})
export const query=(source,...constraints)=>({...source,constraints})
export const getDocsFromServer=async q=>{
 window.__schoolCalls.managed++
 if(window.__schoolMode==='failed')throw Error('synthetic-quota')
 if(window.__schoolMode==='held')return new Promise(resolve=>window.__schoolResolvers.push(()=>resolve({docs:[{id:'late',data:()=>({name:'SHOULD NOT APPEAR'})}]})))
 if(window.__schoolMode==='empty')return {docs:[]}
 const docs=Array.from({length:401},(_,i)=>({id:`synthetic-${i}`,data:()=>({name:`SYNTHETIC school ${i}`,area:'Fictional',type:'Fixture'})}))
 if(q.constraints.at(-1).limit!==401)throw Error('cap probe absent')
 return {docs}
}
export const getDocFromServer=async()=>{
 window.__schoolCalls.bulk++
 if(window.__schoolMode==='failed')throw Error('synthetic-quota')
 if(window.__schoolMode==='held')return new Promise(resolve=>window.__schoolResolvers.push(()=>resolve({exists:()=>true,data:()=>({items:[{id:'late-bulk',name:'SHOULD NOT APPEAR'}]})})))
 return {exists:()=>window.__schoolMode!=='empty',data:()=>({items:[],syncedAt:'2026-11-24'})}
}
export const usePublishedConfig=()=>({items:{}})
