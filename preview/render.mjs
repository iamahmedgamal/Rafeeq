// Renders the preview screens to static HTML with jsdom: no browser automation, no network, fixtures only.
import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { JSDOM } from 'jsdom'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(new URL('..', import.meta.url).pathname)
const require = createRequire(import.meta.url)
const out = path.join(root, 'preview', 'out')

const aliasPlugin = {
  name: 'preview-aliases',
  setup(b) {
    const map = [
      [/^firebase\/firestore$/, 'preview/stubs/firestore.js'],
      [/^firebase\/auth$/, 'preview/stubs/auth.js'],
      [/^firebase\/app$/, 'preview/stubs/auth.js'],
      [/^@capacitor\/core$/, 'preview/stubs/capacitorCore.js'],
      [/(^|\/)firebase$/, 'preview/stubs/appFirebase.js'],
      [/(^|\/)adminAuth$/, 'preview/stubs/adminAuth.js'],
      [/utils\/apiBase(\.js)?$/, 'preview/stubs/apiBase.js']
    ]
    for (const [filter, target] of map) {
      b.onResolve({ filter }, args => ({ path: path.join(root, target) }))
    }
  }
}

const entry = path.join(out, 'entry.cjs')
await build({
  entryPoints: [path.join(root, 'preview', 'entry.jsx')],
  bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic',
  outfile: entry, plugins: [aliasPlugin], logLevel: 'error',
  define: { 'import.meta.env': JSON.stringify({ MODE: 'production', PROD: true, VITE_PREVIEW_READONLY: '1' }) },
  external: ['jsdom']
})
const mod = require(entry)

const css = fs.existsSync(path.join(out, 'app.css')) ? '<link rel="stylesheet" href="app.css">' : ''
const names = process.argv.slice(2)
for (const name of names.length ? names : Object.keys(mod.screens)) {
  const dom = new JSDOM(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8">${css}</head><body><div id="root"></div></body></html>`,
    { url: 'http://preview.invalid/', pretendToBeVisual: true })
  globalThis.window = dom.window
  globalThis.document = dom.window.document
  // Node exposes `navigator` as a getter-only global, so it is defined rather than assigned.
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true })
  globalThis.HTMLElement = dom.window.HTMLElement
  globalThis.Node = dom.window.Node
  globalThis.getComputedStyle = dom.window.getComputedStyle
  globalThis.requestAnimationFrame = cb => setTimeout(() => cb(Date.now()), 16)
  globalThis.cancelAnimationFrame = id => clearTimeout(id)
  globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
  globalThis.localStorage = dom.window.localStorage
  const el = dom.window.document.getElementById('root')
  mod.mount(name, el)
  await new Promise(r => setTimeout(r, 600))
  // Absolute asset paths (`/icon.svg`) have no server behind them in a static file, so they are rewritten to the
  // copy next to the HTML. That is the only thing this harness changes in the markup; the app keeps its own paths.
  const body = dom.window.document.body.innerHTML.replace(/src="\/([^"]+)"/g, 'src="$1"')
  const html = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8">${css}<style>body{margin:0;background:#fff}</style></head><body>${body}</body></html>`
  fs.writeFileSync(path.join(out, `${name}.html`), html)
  console.log(name, 'bytes', html.length, '| text head:', dom.window.document.body.textContent.replace(/\s+/g, ' ').trim().slice(0, 120))
}
