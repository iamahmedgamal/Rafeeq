import { readFileSync, writeFileSync, appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'

const semver = /^\d+\.\d+\.\d+$/

/**
 * The next release, planned from the artifact that actually shipped.
 *
 * `published` is the release manifest's own version and build — the thing a user can install today — and it is the
 * only source of the number. This used to take a `floor` from `public/version.json`, which meant a hand-edited file
 * could name a build that no artifact carried (2.11.0 / 451 against a published 2.10.56 / 398) and the next plan
 * inherited the phantom. `channels.maxBuild` is the highest build any channel has ever produced, so a private build
 * can never be reissued by the public one. `intended` is a deliberate move — a fresh major, or a build number
 * reserved elsewhere — and it may only move forward.
 */
export function planAndroidRelease(published, channels={maxBuild:0}, intended={}) {
  const versionName=String(published?.version??''), buildNumber=published?.build
  if(!semver.test(versionName)||!Number.isSafeInteger(buildNumber)||buildNumber<=0){
    throw new Error('Missing or invalid release metadata')
  }
  const channelMax=channels?.maxBuild ?? 0
  if(!Number.isSafeInteger(channelMax)||channelMax<0)throw new Error('Invalid all-channel build maximum')
  const parts=versionName.split('.').map(Number)
  if(!parts.every(Number.isSafeInteger))throw new Error('Invalid Android version name')
  let version=[parts[0],parts[1],parts[2]+1].join('.')
  if(intended.version!=null){
    const wanted=String(intended.version)
    if(!semver.test(wanted))throw new Error('Invalid intended Android version name')
    const next=wanted.split('.').map(Number)
    const differs=next.findIndex((value,i)=>value!==parts[i])
    if(!(differs>=0&&next[differs]>parts[differs]))throw new Error('Intended version must be above the published one')
    version=wanted
  }
  let build=Math.max(buildNumber+1, channelMax+1)
  if(intended.build!=null){
    const reserved=Number(intended.build)
    if(!Number.isSafeInteger(reserved)||reserved<=buildNumber)throw new Error('Intended build must be above the published one')
    build=Math.max(build,reserved)
  }
  if(build>2100000000)throw new Error('Android version code exceeds its supported limit')
  return {version,build,notes:published?.notes||'',baselineBuild:buildNumber,baselineVersion:versionName}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2)
  const flag=name=>{const at=args.indexOf(name);return at>=0?args[at+1]:undefined}
  const positional=args.filter((arg,i)=>!arg.startsWith('--')&&!(i>0&&args[i-1].startsWith('--')))
  const [, , baselineVersion, baselineBuild, out, baselineApk, channelsFile]=positional
  if(!channelsFile)throw new Error('All-channel inventory required for release')
  const plan=planAndroidRelease(
    {version:baselineVersion,build:Number(baselineBuild)},
    JSON.parse(readFileSync(channelsFile,'utf8')),
    {version:flag('--version'),build:flag('--build')},
  )
  plan.baselineSha256=createHash('sha256').update(readFileSync(baselineApk)).digest('hex')
  writeFileSync(out,JSON.stringify(plan))
  appendFileSync(process.env.GITHUB_OUTPUT,`version=${plan.version}\nbuild=${plan.build}\n`)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY,`## Rafeeq v${plan.version} (Build ${plan.build}) — Android Release\n`)
}
