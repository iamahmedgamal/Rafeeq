// Referral settings are read from the server before display/save. No invented default award.
const valid=value=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0
export function referralAwardSettings(settings){
 const rules=settings?.communityPointsRules
 if(rules!==undefined&&(!rules||typeof rules!=='object'||Array.isArray(rules)))return null
 const out={}
 for(const key of ['referralInviter','referralInvitee']){const value=rules?.[key];if(value!==undefined&&!valid(value))return null;out[key]=value===undefined?'':String(value)}
 return out
}
export function referralAwardInput(value){const s=String(value).trim();return /^\d+$/.test(s)&&valid(Number(s))?Number(s):null}
export function mergeReferralAwards(settings,form,baseline){
 const current=referralAwardSettings(settings)
 if(!current)return{error:'invalid'}
 if(baseline&&Object.keys(current).some(key=>current[key]!==baseline[key]))return{error:'conflict'}
 const inviter=referralAwardInput(form.referralInviter),invitee=referralAwardInput(form.referralInvitee)
 if(inviter===null||invitee===null)return{error:'input'}
 return{rules:{...(settings.communityPointsRules||{}),referralInviter:inviter,referralInvitee:invitee}}
}

export async function commitReferralAwards({transaction,ref,auditRef,form,baseline,actor,timestamp}) {
 const snapshot=await transaction.get(ref),current=snapshot.exists()?snapshot.data():{},merged=mergeReferralAwards(current,form,baseline)
 if(merged.error)throw Error(merged.error==='conflict'?'نقاط الدعوة اتغيرت من نسخة تانية. أعد تحميل الإعدادات قبل الحفظ.':'إعدادات المصدر أو القيم غير صالحة. أعد التحميل.')
 transaction.set(ref,{communityPointsRules:merged.rules},{merge:true})
 transaction.set(auditRef,{action:'save_referral_points',by:actor,ts:timestamp,before:referralAwardSettings(current),after:{referralInviter:String(merged.rules.referralInviter),referralInvitee:String(merged.rules.referralInvitee)}})
}
