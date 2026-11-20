import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const revision=command=>{try{return execFileSync('git',command,{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}catch{return ''}}
const defaults=JSON.parse(readFileSync(new URL('./public/version.json',import.meta.url),'utf8'))
const version=process.env.VITE_ANDROID_RELEASE_VERSION||defaults.version
const build=Number(process.env.VITE_ANDROID_RELEASE_BUILD)||defaults.build
const sha=process.env.VERCEL_GIT_COMMIT_SHA||revision(['rev-parse','HEAD'])
const branch=process.env.VERCEL_GIT_COMMIT_REF||revision(['branch','--show-current'])
const webBuild={version,build,sha:/^[a-f0-9]{40}$/.test(sha)?sha:'',branch}

export default defineConfig({
  plugins: [react(),{
    name:'rafeeq-build-info',
    generateBundle(){this.emitFile({type:'asset',fileName:'build-info.json',source:JSON.stringify(webBuild)})}
  }],
  define:{'import.meta.env.VITE_RAFEEQ_WEB_BUILD':JSON.stringify(webBuild)},
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore', 'firebase/messaging'],
          icons: ['lucide-react']
        }
      }
    }
  }
})
