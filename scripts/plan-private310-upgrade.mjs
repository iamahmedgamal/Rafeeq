import {readFileSync,writeFileSync} from 'node:fs'
const [input,output]=process.argv.slice(2)
const plan=JSON.parse(readFileSync(input,'utf8'))
if(plan.build!==311||plan.version!=='2.10.14')throw Error('Private310 upgrade gate expects integrated2.10.14/311')
writeFileSync(output,JSON.stringify({...plan,baselineBuild:310,baselineVersion:'2.10.14',baselineSha256:'11b67ecc9e7d436e30d41539778901880f509180a6218a5e8594368cf000fa6d'}))
