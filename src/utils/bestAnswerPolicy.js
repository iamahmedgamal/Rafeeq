export const BEST_ANSWER_POLICY_ID='current-answer-v1'
export function bestAnswerPolicy(value,fallback=15){
 return {schemaVersion:1,policyId:BEST_ANSWER_POLICY_ID,enabled:value?.enabled!==false,bonus:Number.isInteger(value?.bonus)&&value.bonus>=0&&value.bonus<=100?value.bonus:Number.isInteger(fallback)&&fallback>=0&&fallback<=100?fallback:15}
}
export function validBestAnswerPolicy(value){
 return !!value&&value.schemaVersion===1&&value.policyId===BEST_ANSWER_POLICY_ID&&typeof value.enabled==='boolean'&&Number.isInteger(value.bonus)&&value.bonus>=0&&value.bonus<=100&&Object.keys(value).every(key=>['schemaVersion','policyId','enabled','bonus'].includes(key))
}
