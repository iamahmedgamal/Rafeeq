// The module (not the plugin Proxy) is what the promise resolves to: a resolved Proxy would be
// treated as a thenable and never settle on Android.
let hapticsImport=null
let lastHapticAt=0
const getHapticsModule=()=>(hapticsImport||=import('@capacitor/haptics'))

const HAPTIC_KEY='rfq_haptic_level'
const VALID_LEVELS=new Set(['off','light','medium','heavy'])

export const HAPTIC_LEVELS=[
  {id:'off',label:'إيقاف'},
  {id:'light',label:'خفيف'},
  {id:'medium',label:'متوسط'},
  {id:'heavy',label:'قوي'}
]

// Off unless the member asks for it. The shake is a preference, not a default: a phone that buzzes on every tap
// is the app deciding something for someone who never chose it (Ahmed, 8 Dec). Someone who wants it turns it on
// from حسابي → «قوة الاهتزاز», and a level already chosen stays as it was.
const DEFAULT_LEVEL='off'

export function getHapticLevel(){
  try{
    if(typeof localStorage==='undefined')return DEFAULT_LEVEL
    const v=localStorage.getItem(HAPTIC_KEY)
    return VALID_LEVELS.has(v)?v:DEFAULT_LEVEL
  }catch{return DEFAULT_LEVEL}
}

export function setHapticLevel(level,preview=false){
  const next=VALID_LEVELS.has(level)?level:DEFAULT_LEVEL
  try{if(typeof localStorage!=='undefined')localStorage.setItem(HAPTIC_KEY,next)}catch{}
  if(preview&&next!=='off')haptic(12,true)
  return next
}

export function haptic(ms=10,force=false){
  try{
    // The shake is its own setting, not a part of reduce-motion. The level the user picked
    // (خفيف/متوسط/قوي/إيقاف) is what governs it: someone who asked for less movement on screen
    // still wants to feel that a tap landed. reduce-motion is handled in CSS, where it belongs.
    const level=getHapticLevel()
    if(level==='off')return
    // Avoid a vibration burst when multiple nested UI handlers fire together.
    const now=Date.now()
    if(!force&&now-lastHapticAt<350)return
    lastHapticAt=now
    if(typeof window!=='undefined'&&window.Capacitor?.isNativePlatform?.()){
      const style=level==='heavy'?'HEAVY':level==='medium'?'MEDIUM':'LIGHT'
      getHapticsModule().then(m=>m.Haptics.impact({style}).catch(()=>{})).catch(()=>{})
      return
    }
    if(typeof navigator!=='undefined'&&typeof navigator.vibrate==='function'){
      const mult=level==='heavy'?2.6:level==='medium'?1.5:0.7
      navigator.vibrate(Math.max(4,Math.round((Number(ms)||10)*mult)))
    }
  }catch{}
}
