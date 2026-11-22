// Explicit local-only build. Never run for a production deployment.
import { build, mergeConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import config from '../vite.config.js'
const root=fileURLToPath(new URL('../',import.meta.url))
await build(mergeConfig(config,{
  configFile:false, root,
  define:{'import.meta.env.VITE_FIREBASE_EMULATORS':JSON.stringify('1')},
  build:{outDir:process.env.RAFEEQ_QA_DIST||'/tmp/rafeeq-b4-dist',emptyOutDir:true,rollupOptions:{input:{app:root+'index.html',b4:root+'harness-local/b4-preview.html'}}}
}))
