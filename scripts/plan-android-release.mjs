import { readFileSync, writeFileSync, appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'

const semver = /^\d+\.\d+\.\d+$/
export function planAndroidRelease(floor, published) {
  const versions=[floor.version,published.version]
  const builds=[floor.build,published.build]
  if(!versions.every(value=>semver.test(value))||!builds.every(value=>Number.isSafeInteger(value)&&value>0)){
    throw new Error('Missing or invalid release metadata')
  }
  const [intended,current]=versions.map(value=>value.split('.').map(Number))
  if(![...intended,...current].every(Number.isSafeInteger))throw new Error('Invalid Android version name')
  const difference=intended.findIndex((value,i)=>value!==current[i])
  const version=difference>=0&&intended[difference]>current[difference]?floor.version:[current[0],current[1],current[2]+1].join('.')
  const build=Math.max(floor.build,published.build+1)
  if(build>2100000000)throw new Error('Android version code exceeds its supported limit')
  return {version,build,notes:floor.notes||'',baselineBuild:published.build,baselineVersion:published.version}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [, , baselineVersion, baselineBuild, out, baselineApk]=process.argv
  const floor=JSON.parse(readFileSync('public/version.json','utf8'))
  const plan=planAndroidRelease(floor,{version:baselineVersion,build:Number(baselineBuild)})
  if(process.env.RAFEEQ_PRIVATE_CANDIDATE==='true')plan.build=Math.max(plan.build,317)
  if(process.env.RAFEEQ_PRIVATE_CANDIDATE==='true')plan.notes=''
  if(process.env.RAFEEQ_NON_RADIO_CANDIDATE==='true') {
    if(process.env.RAFEEQ_PRIVATE_CANDIDATE!=='true')throw new Error('Non-radio mode requires a private candidate')
    plan.publicPromotionEligible=false
    plan.validationScope='private-non-radio'
    plan.incompleteAcceptance=['radio-playback','physical-device']
  }
  plan.baselineSha256=createHash('sha256').update(readFileSync(baselineApk)).digest('hex')
  writeFileSync(out,JSON.stringify(plan))
  appendFileSync(process.env.GITHUB_OUTPUT,`version=${plan.version}\nbuild=${plan.build}\n`)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY,`## Rafeeq v${plan.version} (Build ${plan.build}) — Android Release\n`)
}
