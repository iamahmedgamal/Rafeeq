import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
export function verifyPrivate313SmokeSource(run,jobs){
 if(run.id!==45369283175||run.head_sha!=='da93ad78a84f6fda971ed761ae2d729ad6abe921'||run.head_branch!=='staging/rafeeq-priority-five-r209'||run.event!=='workflow_dispatch'||run.status!=='completed'||run.conclusion!=='failure')throw Error('Not the inspected313 source run')
 const apk=jobs.jobs?.find(j=>j.name==='apk'),steps=apk?.steps||[]
 const required=['Install dependencies and verify project','Firestore rules tests (emulator)','Build web application','Create Android project','Verify all bundled notification tones are short','Build Signed Release APK','Verify APK against the approved signing certificate','Upload verified beta APK','Test signed Android upgrade on emulator','Test private312 to integrated313 in-place upgrade']
 for(const name of required)if(steps.find(s=>s.name===name)?.conclusion!=='success')throw Error('Required313 step not successful: '+name)
 const failed=steps.filter(s=>s.conclusion==='failure')
 if(failed.length!==1||failed[0].name!=='Test the exact signed candidate critical navigation offline')throw Error('Unexpected failure beyond inspected smoke harness')
 if(jobs.jobs?.find(j=>j.name==='Publish the inspected exact-source Android artifact')?.conclusion!=='skipped')throw Error('Private publication not skipped')
 return true
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)verifyPrivate313SmokeSource(...process.argv.slice(2).map(p=>JSON.parse(readFileSync(p,'utf8'))))
