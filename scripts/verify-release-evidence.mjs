import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function verifyReleaseRun(run, sha) {
  if (!/^[a-f0-9]{40}$/.test(sha) || run?.head_sha !== sha || run.path !== '.github/workflows/android-apk.yml' || !(run.head_branch === 'main' || (run.head_branch?.startsWith('staging/') && run.event === 'workflow_dispatch')) || run.status !== 'completed' || run.conclusion !== 'success' || !['push', 'workflow_dispatch'].includes(run.event)) throw new Error('A successful exact-source main or private staging candidate run is required')
  return true
}
export function releaseArtifacts(payload) {
  if (payload?.artifacts?.some(row=>/PRIVATE-NONRADIO/.test(row.name))) throw new Error('Private non-radio candidates cannot be publicly promoted')
  if (!Array.isArray(payload?.artifacts)) throw new Error('Artifact list unavailable')
  const pick = pattern => {
    const matches = payload.artifacts.filter(row => !row.expired && pattern.test(row.name))
    if (matches.length !== 1) throw new Error('Expected one unexpired verified artifact')
    return matches[0].name
  }
  return { apk: pick(/^Rafeeq-v\d+\.\d+\.\d+-Build-\d+-Signed-APK$/), native: pick(/^Rafeeq-final-native-evidence-\d+$/) }
}
export function verifyNativeReleaseEvidence(result) {
  const expected = ['home','services','transit','family','worship','bills','cold-relaunch']
  if (result?.package !== 'eg.rafeeq.app' || result.requestedTabBehaviorVerified !== true || result.ipv4AndIpv6RulesVerifiedBeforeAndAfter !== true || result.coldLaunch !== true || result.fatalExceptionInLogcat !== false || !Array.isArray(result.errors) || result.errors.length || !Array.isArray(result.screens) || result.screens.length !== expected.length || new Set(result.screens.map(row=>row.tabRequested)).size !== expected.length || expected.some(tab=>!result.screens.some(row=>row.tabRequested===tab&&row.pageIdentityVerified===true&&row.processAlive===true))) throw new Error('Native evidence is incomplete or failed')
  return true
}
export function verifyEmbeddedSource(info, sha) {
  if (!/^[a-f0-9]{40}$/.test(sha) || (info?.sha || info?.commit) !== sha) throw new Error('APK embedded source does not match the selected commit')
  return true
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , mode, file, sha] = process.argv
  const value=JSON.parse(readFileSync(file,'utf8'))
  if(mode==='run')verifyReleaseRun(value,sha)
  else if(mode==='native')verifyNativeReleaseEvidence(value)
  else if(mode==='source')verifyEmbeddedSource(value,sha)
  else if(mode==='artifacts')console.log(JSON.stringify(releaseArtifacts(value)))
  else throw new Error('Unknown verification mode')
}
