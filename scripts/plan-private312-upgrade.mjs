import {readFileSync,writeFileSync} from 'node:fs'
const [input,output]=process.argv.slice(2)
const plan=JSON.parse(readFileSync(input,'utf8'))
if(plan.build!==313||plan.version!=='2.10.14')throw Error('Private312 upgrade gate expects integrated2.10.14/313')
writeFileSync(output,JSON.stringify({...plan,baselineBuild:312,baselineVersion:'2.10.14',baselineSha256:'bc83c32b5582ffcfcb965bb593adcdd64c849f36b9db4c69b6535049e27d4a08'}))
