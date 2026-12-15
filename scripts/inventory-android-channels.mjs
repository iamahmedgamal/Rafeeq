import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
// Read all retained signed artifacts, including private staging channels. Fail closed on API errors.
export function artifactBuilds(pages){
 if(!Array.isArray(pages)||!pages.length)throw Error('Missing all-channel artifact inventory')
 return pages.flatMap(page=>{if(!Array.isArray(page.artifacts))throw Error('Invalid artifact inventory');return page.artifacts})
  .filter(a=>!a.expired&&/Signed-APK$/i.test(a.name||'')&&!/^rafeeq-native-.*-signed-apk$/i.test(a.name||''))
  .map(a=>{const match=a.name.match(/Build-(\d+)-Signed-APK$/i);if(!match)throw Error('Unrecognized signed artifact version: '+a.name);return {build:Number(match[1]),id:a.id,name:a.name,run:a.workflow_run?.id}})
}
if(process.argv[1]?.endsWith('/inventory-android-channels.mjs')){
 const repo=process.env.GITHUB_REPOSITORY;if(!repo)throw Error('Missing repository')
 const pages=JSON.parse(execFileSync('gh',['api','--paginate','--slurp',`repos/${repo}/actions/artifacts?per_page=100`],{encoding:'utf8',maxBuffer:16*1024*1024}))
 const artifacts=artifactBuilds(pages)
 const retained=JSON.parse(readFileSync('android-src/distributed-builds.json','utf8'))
 const maxBuild=Math.max(...retained.builds,...artifacts.map(a=>a.build))
 if(!Number.isSafeInteger(maxBuild)||maxBuild<317)throw Error('Invalid all-channel maximum')
 writeFileSync(process.argv[2],JSON.stringify({maxBuild,artifacts,knownDistributed:retained.builds},null,2))
}
