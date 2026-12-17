import { communityText } from './communityI18n.js'

export function communityFeedErrorText(code,en=false){
  const lang=en?'en':'ar'
  const base=communityText(lang,'المشاركات ما اتحمّلتش.')
  if(code==='failed-precondition')return base+communityText(lang,' فهرس المشاركات لسه مش جاهز (failed-precondition).')
  if(code==='permission-denied')return base+communityText(lang,' القراءة اترفضت (permission-denied). السبب مش مؤكد. المشاركات المحمّلة محفوظة؛ حاول تاني.')
  if(code==='unavailable')return base+communityText(lang,' اتأكد من الاتصال بالنت.')
  return base+communityText(lang,' حاول تاني.')
}
