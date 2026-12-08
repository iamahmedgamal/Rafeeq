const canonical=value=>JSON.stringify(value)
export function changedSettings(beforeForm,afterForm,keys=Object.keys(afterForm)){
 return Object.fromEntries(keys.filter(key=>canonical(beforeForm?.[key])!==canonical(afterForm[key])).map(key=>[key,afterForm[key]]))
}
export function settingsFieldSnapshot(value,keys){return Object.fromEntries(keys.filter(key=>Object.hasOwn(value||{},key)).map(key=>[key,value[key]]))}
export async function commitSettingsPatch({transaction,ref,auditRef,expected,after,actor,timestamp,section,retire={}}){
 const keys=Object.keys(after)
 if(!keys.length)throw Error('مفيش تغيير للحفظ.')
 const snapshot=await transaction.get(ref),current=snapshot.exists()?snapshot.data():{},before=settingsFieldSnapshot(current,keys)
 if(canonical(before)!==canonical(expected))throw Error('واحد من الحقول المختارة اتغير من نسخة تانية. ألغِ المراجعة وأعد القراءة. المسودة لسه موجودة.')
 transaction.set(ref,after,{merge:true})
 // Fields this build no longer reads are deleted here, in the same transaction, so a save is also the cleanup.
 const retired=Object.keys(retire).filter(key=>Object.hasOwn(current,key))
 if(retired.length)transaction.set(ref,Object.fromEntries(retired.map(key=>[key,retire[key]])),{merge:true})
 transaction.set(auditRef,{action:'save_settings',section,by:actor,ts:timestamp,before,after,keys,retired})
}
