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
import {installChunkReload} from './utils/chunkReload'
installChunkReload()
const isCapNative=!!(typeof window!=='undefined'&&window.Capacitor?.isNativePlatform?.());
if(!isCapNative&&'serviceWorker' in navigator&&import.meta.env.PROD)addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))
createRoot(document.getElementById('root')).render(<RafeeqRoot/>)
