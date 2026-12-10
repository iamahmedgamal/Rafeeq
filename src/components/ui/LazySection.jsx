import {useEffect,useState,Suspense} from 'react'
import {LoadingState} from './StateViews'

// Main, 10 Dec (transit, offline): a lazy section that never arrives left the reader on «جاري تحميل القسم...»
// forever with nothing to press. The chunk request can hang instead of failing (dead network, a proxy that holds
// the request), so there is no rejection to hand to the error boundary. After `timeoutMs` the screen says so and
// offers one button. The button reloads: a stale chunk hash after a deploy is the other way a section never
// arrives, and a reload is the retry that re-fetches the chunk itself.
// The timer only speaks when the section never mounted. A slow first compile can take a while and then arrive, and
// an error that replaces content which was about to render is worse than the wait it was covering.
// The sentences below take `lang`, like every other component that prints Arabic (tests/componentLanguage).
function Ready({onReady,children}){
  useEffect(()=>{onReady()},[])
  return children
}

export default function LazySection({children,text='جاري تحميل القسم...',timeoutMs=10000,lang='ar'}){
  const [late,setLate]=useState(false)
  const [loaded,setLoaded]=useState(false)
  const en=lang==='en'
  useEffect(()=>{
    setLate(false)
    if(loaded)return
    const timer=setTimeout(()=>setLate(true),timeoutMs)
    return ()=>clearTimeout(timer)
  },[timeoutMs,loaded])
  if(late&&!loaded)return (
    <section data-testid="lazy-section-timeout" aria-live="polite" className="space-y-2 rounded-2xl border border-line bg-white p-5 text-center dark:border-night-line dark:bg-night-2">
      <p className="text-sm font-extrabold">{en?'We could not load this section':'مقدرناش نحمّل القسم'}</p>
      <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{en?'The connection may be down, or it is taking too long. Try again.':'يمكن النت واقف أو التحميل اتأخر. جرّب تاني.'}</p>
      <button type="button" onClick={()=>{try{window.location.reload()}catch{}}} className="min-h-11 rounded-xl bg-brand px-4 text-sm font-bold text-white">{en?'Try again':'جرّب تاني'}</button>
    </section>
  )
  return <Suspense fallback={<LoadingState text={text}/>}><Ready onReady={()=>setLoaded(true)}>{children}</Ready></Suspense>
}
