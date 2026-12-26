export function parseAdminPoints(value){
  if(typeof value!=='number'&&(typeof value!=='string'||!/^\d+$/.test(value.trim())))return null
  const points=Number(value)
  return Number.isSafeInteger(points)&&points>=0&&points<=10000000?points:null
}
export function validAdminPointsReason(value){
  return typeof value==='string'&&value.trim().length>=3
}
