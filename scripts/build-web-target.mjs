// Cross-platform, separate outputs. Keep the original APK preflight in npm run build.
import { spawnSync } from 'node:child_process'
const target = process.argv[2]
if (!['site','dashboard'].includes(target)) throw new Error('Expected site or dashboard')
const env = {
  ...process.env, CF_PAGES: '0', VITE_PLAY_BUILD:'0',
  VITE_LANDING_ONLY: target==='site'?'1':'0',
  VITE_DASHBOARD_ONLY: target==='dashboard'?'1':'0'
}
for (const args of [
  ['run','sync:bundle'],
  ['run','brand:check'], ['run','brand:agreement'], ['run','release:check'],
  ['run','check:generated'], ['run','licences:check'], ['run','generate:pages'], ['run','licences'],
  ['exec','--offline','--','vite','build','--outDir','dist-'+target]
]) {
  const result = spawnSync(process.execPath,[process.env.npm_execpath,...args],{env,stdio:'inherit'})
  if (result.status !== 0) process.exit(result.status || 1)
}
