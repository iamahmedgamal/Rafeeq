import {readFileSync} from 'node:fs'
export function verify(run,jobs){
 if(run.id!==45409141341||run.head_sha!=='d9c10b831ab5e5fe03feb676b02e0fe9d14af34c'||run.head_branch!=='staging/rafeeq-first-five-radio'||run.event!=='workflow_dispatch'||run.status!=='completed'||run.conclusion!=='failure')throw Error('Not inspected316 source')
 const steps=jobs.jobs.find(j=>j.name==='apk')?.steps||[]
 for(const name of ['Install dependencies and verify project','Firestore rules tests (emulator)','Build web application','Create Android project','Build Signed Release APK','Verify APK against the approved signing certificate','Upload verified beta APK'])if(steps.find(s=>s.name===name)?.conclusion!=='success')throw Error('Missing successful source gate:'+name)
 const failures=steps.filter(s=>s.conclusion==='failure').map(s=>s.name)
 if(JSON.stringify(failures)!==JSON.stringify(['Boot Android emulator and check infrastructure','Keep packaged native diagnostic evidence','Keep final native evidence for inspection before publication']))throw Error('Unexpected source failure')
 if(jobs.jobs.find(j=>j.name==='Publish the inspected exact-source Android artifact')?.conclusion!=='skipped')throw Error('Publication not skipped')
 return true
}
if(process.argv.length>2)verify(...process.argv.slice(2).map(p=>JSON.parse(readFileSync(p,'utf8'))))
