// أول import في الملف: بيحط الـshims قبل أي موديول تاني، لأن أي موديول بيستخدم API ناقصة بيرمي وقت التحميل.
import './utils/webview91'
import React from 'react'
import {createRoot} from 'react-dom/client'
import '@fontsource/alexandria/arabic-400.css'
import '@fontsource/alexandria/arabic-500.css'
import '@fontsource/alexandria/arabic-600.css'
import '@fontsource/alexandria/arabic-700.css'
import '@fontsource/alexandria/latin-400.css'
import '@fontsource/alexandria/latin-700.css'
import RafeeqRoot from './RafeeqRoot'
import {syncEgyptMonths} from './utils/hijriMonthsSync'
import './index.css'
import './motion/motion.css'
import {installChunkReload} from './utils/chunkReload'
import {isPanelHost} from './utils/panelHosts'
import {isLocalHost} from './previewReadonly'
import {hasProjectPath} from './admin/projectRegistry'
import {init as initMotion} from './motion/motion.js'
installChunkReload()
// The native alarm scheduler keeps the prayer plan; this is the one place it is handed over, so every screen that
// saves notification preferences ends up with an armed plan. Both modules are loaded after the first paint on
// purpose: importing them here put the whole notification-prefs module (every city and every Arabic string) inside
// the entry chunk, and nothing on the first screen reads it. Until the wiring lands the writer is a no-op, so a
// screen that saves before it does not throw - it just saves again once the plan can be armed.
const wireAdhanPlan=()=>Promise.all([import('./utils/notificationPrefs'),import('./utils/adhanPlan')])
  .then(([prefs,plan])=>{const {writeAdhanPlan,refreshAdhanCapability}=plan;prefs.setAdhanPlanWriter(writeAdhanPlan);prefs.setAdhanCapabilityReader(refreshAdhanCapability)})
  .catch(()=>{})
initMotion()
const isCapNative=!!(typeof window!=='undefined'&&window.Capacitor?.isNativePlatform?.());
if(import.meta.env.VITE_LANDING_ONLY==='1'&&'serviceWorker' in navigator)addEventListener('load',()=>Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rafeeq-')).map(k=>caches.delete(k)))),navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.filter(r=>r.active?.scriptURL.endsWith('/sw.js')).map(r=>r.unregister()))) ]).catch(()=>{}))
// الداشبورد أداة إدارة داخلية: الـoffline مش ميزة فيه، والـservice worker كلّفنا الحاجة الوحيدة اللي بتفرق — إن اللي على
// الشاشة يبقى هو اللي منشور. مرتين يوم ٢٠ ديسمبر ٢٠٢٦ تصليح منشور بان مش موجود لأن المتصفح كان شغال على الباندل اللي
// قبله، والـcache-busting في العنوان مكانش بينفع لأن الـworker بيرد التنقّل من الكاش بتاعه (أحمد، ٢٠ ديسمبر ٢٠٢٦).
// فالبانل ما بيسجّلش واحد خالص، والمتصفح اللي عنده واحد قديم بيتنضّف هنا ويتعمل له reload مرة واحدة.
const onPanelHost=typeof window!=='undefined'&&isPanelHost(window.location.hostname)
if(onPanelHost&&'serviceWorker' in navigator)addEventListener('load',()=>{
  const controlled=!!navigator.serviceWorker.controller
  const clearCaches=typeof caches!=='undefined'?caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rafeeq-')).map(k=>caches.delete(k)))):Promise.resolve()
  return Promise.all([clearCaches,navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.map(r=>r.unregister())))])
    .then(()=>{
      // الـreload مقصود: من غيره الصفحة اللي قدام الشخص بتفضل شغالة على الباندل اللي بدأت بيه. علم في sessionStorage
      // بيخليها تحصل مرة واحدة لكل تاب، فمفيش لوب.
      if(!controlled)return
      try{if(sessionStorage.getItem('rfq_panel_sw_cleared'))return;sessionStorage.setItem('rfq_panel_sw_cleared','1')}catch{return}
      location.reload()
    }).catch(()=>{})
})
if(import.meta.env.VITE_LANDING_ONLY!=='1'&&!onPanelHost&&!isCapNative&&'serviceWorker' in navigator&&import.meta.env.PROD)addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))
// The month file the dashboard writes has to land in the key the date code already merges, or a month set by hand
// never reaches a phone. Paint first and paint once more only when the file actually landed, so a slow read never
// holds up the first screen and a failed one leaves the bundled table exactly as it was.
const root=createRoot(document.getElementById('root'))
const paint=()=>root.render(<RafeeqRoot/>)
paint()
// The review-only administration entry does not start unrelated app/prayer requests before authentication.
const projectReview=import.meta.env.VITE_UNIFIED_ADMIN_REVIEW==='1'&&new URLSearchParams(location.search).get('admin_preview')!=='1'&&!isCapNative&&import.meta.env.VITE_PLAY_BUILD!=='1'&&import.meta.env.VITE_LANDING_ONLY!=='1'&&(onPanelHost||(isLocalHost(location.hostname)&&(hasProjectPath(location.pathname)||location.hash==='#admin'||(location.pathname==='/'&&import.meta.env.VITE_DASHBOARD_ONLY==='1'))))
if(!projectReview){
  if(typeof requestIdleCallback==='function')requestIdleCallback(wireAdhanPlan);else setTimeout(wireAdhanPlan,0)
  syncEgyptMonths().then(result=>{if(result.updated)paint()}).catch(()=>{})
}
