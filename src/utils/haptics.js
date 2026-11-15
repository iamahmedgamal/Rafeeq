export function haptic(ms=10){
  try{
    if(typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
    if(typeof navigator!=='undefined'&&typeof navigator.vibrate==='function')navigator.vibrate(ms)
  }catch{}
}
