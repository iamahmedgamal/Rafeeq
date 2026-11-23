export const db={}
window.__configWatches=[];window.__configProbes=0;window.__configStops=0
export const doc=(_db,_collection,kind)=>({kind})
export const onSnapshot=(reference,_options,next,fail)=>{const row={kind:reference.kind,next,fail,active:true};window.__configWatches.push(row);return()=>{row.active=false;window.__configStops++}}
export const getDocFromServer=async()=>{window.__configProbes++;throw Error('synthetic offline')}
window.__configEmit=(kind,value)=>{for(const row of window.__configWatches)if(row.active&&row.kind===kind)row.next({metadata:{fromCache:false},exists:()=>true,data:()=>value})}
window.__configFail=kind=>{for(const row of window.__configWatches)if(row.active&&row.kind===kind)row.fail({code:'permission-denied'})}
