export const vaultDaysSnapshot=value=>Object.hasOwn(value||{},'vaultAlertDays')?{vaultAlertDays:value.vaultAlertDays}:{}
export function parseVaultDays(input){
 const text=String(input).trim()
 if(!text)return []
 const parts=text.split(/[,،]/).map(value=>value.trim())
 if(parts.some(value=>!/^\d+$/.test(value)||!Number.isSafeInteger(Number(value))))throw Error('اكتب أيام صحيحة غير سالبة، مفصولة بفاصلة. مفيش قيمة هتتحذف أو تتحول لصفر تلقائيًا.')
 return [...new Set(parts.map(Number))]
}
export async function commitVaultDays({transaction,ref,auditRef,expected,after,actor,timestamp}){
 if(!Array.isArray(after)||after.some(day=>!Number.isSafeInteger(day)||day<0))throw Error('قيم الأيام غير صالحة.')
 const snapshot=await transaction.get(ref),current=snapshot.exists()?snapshot.data():{},before=vaultDaysSnapshot(current)
 if(JSON.stringify(before)!==JSON.stringify(expected))throw Error('أيام تنبيهات الخزنة اتغيرت. ألغِ المراجعة وأعد القراءة. المسودة موجودة.')
 transaction.set(ref,{vaultAlertDays:after},{merge:true})
 transaction.set(auditRef,{action:'save_vault_alert_days',by:actor,ts:timestamp,before,after:{vaultAlertDays:after}})
}
