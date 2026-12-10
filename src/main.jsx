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
if(import.meta.env.VITE_LANDING_ONLY!=='1'&&!isCapNative&&'serviceWorker' in navigator&&import.meta.env.PROD)addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))
// The month file the dashboard writes has to land in the key the date code already merges, or a month set by hand
// never reaches a phone. Paint first and paint once more only when the file actually landed, so a slow read never
// holds up the first screen and a failed one leaves the bundled table exactly as it was.
const root=createRoot(document.getElementById('root'))
const paint=()=>root.render(<RafeeqRoot/>)
paint()
if(typeof requestIdleCallback==='function')requestIdleCallback(wireAdhanPlan);else setTimeout(wireAdhanPlan,0)
syncEgyptMonths().then(result=>{if(result.updated)paint()}).catch(()=>{})
