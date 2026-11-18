// The module (not the plugin Proxy) is what the promise resolves to: a resolved Proxy would be
// treated as a thenable and never settle on Android.
let hapticsImport=null
const getHapticsModule=()=>(hapticsImport||=import('@capacitor/haptics'))

export function haptic(ms=10){
  try{
    if(typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
    if(typeof window!=='undefined'&&window.Capacitor?.isNativePlatform?.()){
      getHapticsModule().then(m=>m.Haptics.impact({style:'LIGHT'}).catch(()=>{})).catch(()=>{})
      return
    }
    if(typeof navigator!=='undefined'&&typeof navigator.vibrate==='function')navigator.vibrate(ms)
  }catch{}
}
