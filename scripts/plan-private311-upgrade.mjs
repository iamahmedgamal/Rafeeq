import {readFileSync,writeFileSync} from 'node:fs'
const [input,output]=process.argv.slice(2)
const plan=JSON.parse(readFileSync(input,'utf8'))
if(plan.build!==312||plan.version!=='2.10.14')throw Error('Private311 upgrade gate expects integrated2.10.14/312')
writeFileSync(output,JSON.stringify({...plan,baselineBuild:311,baselineVersion:'2.10.14',baselineSha256:'c4c83de21bf2889597ee7b7ec849c1afa021cc218124b44504886784920fa023'}))
