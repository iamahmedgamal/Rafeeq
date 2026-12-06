import React from 'react'
import {createRoot} from 'react-dom/client'
import '@fontsource/alexandria/arabic-400.css'
import '@fontsource/alexandria/arabic-500.css'
import '@fontsource/alexandria/arabic-600.css'
import '@fontsource/alexandria/arabic-700.css'
import '@fontsource/alexandria/latin-400.css'
import '@fontsource/alexandria/latin-700.css'
import RafeeqRoot from './RafeeqRoot'
import './index.css'
import './motion/motion.css'
import {installChunkReload} from './utils/chunkReload'
import {init as initMotion} from './motion/motion.js'
installChunkReload()
initMotion()
const isCapNative=!!(typeof window!=='undefined'&&window.Capacitor?.isNativePlatform?.());
if(import.meta.env.VITE_LANDING_ONLY==='1'&&'serviceWorker' in navigator)addEventListener('load',()=>Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rafeeq-')).map(k=>caches.delete(k)))),navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.filter(r=>r.active?.scriptURL.endsWith('/sw.js')).map(r=>r.unregister()))) ]).catch(()=>{}))
if(import.meta.env.VITE_LANDING_ONLY!=='1'&&!isCapNative&&'serviceWorker' in navigator&&import.meta.env.PROD)addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))
createRoot(document.getElementById('root')).render(<RafeeqRoot/>)
