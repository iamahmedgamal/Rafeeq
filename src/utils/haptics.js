let HapticsMod=null
async function getHaptics(){
  if(HapticsMod)return HapticsMod
  try{
    const m=await import('@capacitor/haptics')
    HapticsMod=m.Haptics
    return HapticsMod
  }catch{return null}
}

export function haptic(ms=10){
  try{
    if(typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
    if(typeof window!=='undefined'&&window.Capacitor?.isNativePlatform?.()){
      getHaptics().then(h=>h?.impact?.({style:'LIGHT'}).catch(()=>{})).catch(()=>{})
      return
    }
    if(typeof navigator!=='undefined'&&typeof navigator.vibrate==='function')navigator.vibrate(ms)
  }catch{}
}
