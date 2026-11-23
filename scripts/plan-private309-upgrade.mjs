import {readFileSync,writeFileSync} from 'node:fs'
const [input,output]=process.argv.slice(2)
const plan=JSON.parse(readFileSync(input,'utf8'))
if(plan.build!==310||plan.version!=='2.10.14')throw Error('Private309 upgrade gate expects integrated2.10.14/310')
writeFileSync(output,JSON.stringify({...plan,baselineBuild:309,baselineVersion:'2.10.14',baselineSha256:'9aaa747a803642b9a86378397d749a9be9a5d02f94ebc6f9623ba04257097492'}))
