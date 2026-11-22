import {readFileSync,writeFileSync} from 'node:fs'
const [input,output]=process.argv.slice(2)
const plan=JSON.parse(readFileSync(input,'utf8'))
if(plan.build!==302||plan.version!=='2.10.10')throw Error('Delivered301 upgrade gate expects final2.10.10/302')
writeFileSync(output,JSON.stringify({...plan,baselineBuild:301,baselineVersion:'2.10.9',baselineSha256:'4d13663c1ca809633589a76cc829b5b927921746231a661c3a46fe5152ef88a9'}))
