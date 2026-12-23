import { fileURLToPath } from 'node:url'
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
const require = createRequire(import.meta.url)
const root = path.resolve(fileURLToPath(new URL('.', import.meta.url)))
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-'))
const entry = `import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import LT from './src/components/LifeTimeline.jsx';
export const html=(p)=>render(<LT {...p}/>);`
const out = path.join(dir,'lt.cjs')
await build({ stdin:{contents:entry, resolveDir:root, loader:'jsx'}, bundle:true, platform:'node', format:'cjs', jsx:'automatic', define:{'import.meta.env':'{}'}, outfile:out, logLevel:'error' })
globalThis.localStorage = { getItem:(k)=> k==='rfq_lang'||k==='lang' ? 'en' : null, setItem(){}, removeItem(){} }
globalThis.window = globalThis
const m = require(out)
const html = m.html({ onNavigate(){}, disabledSections:[] })
console.log('LEN', html.length)
console.log('hasArabic', /[\u0600-\u06FF]/.test(html))
console.log(html.slice(0, 600))
