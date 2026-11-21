export function communityFeedErrorText(code,en=false){
  const base=en?'Could not load the feed.':'المشاركات ما اتحمّلتش.'
  if(code==='failed-precondition')return base+(en?' The feed index is not ready yet (failed-precondition).':' فهرس المشاركات لسه مش جاهز (failed-precondition).')
  if(code==='permission-denied')return base+(en?' Sign in with a verified email (permission-denied).':' سجّل الدخول ببريد مؤكد (permission-denied).')
  if(code==='unavailable')return base+(en?' Check your connection.':' اتأكد من الاتصال بالنت.')
  return base+(en?' Try again.':' حاول تاني.')
}
