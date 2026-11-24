import {readFileSync,writeFileSync} from 'node:fs'
const [input,output]=process.argv.slice(2)
const plan=JSON.parse(readFileSync(input,'utf8'))
if(plan.build!==315||plan.version!=='2.10.14')throw Error('Private314 upgrade gate expects first-five2.10.14/315')
writeFileSync(output,JSON.stringify({...plan,baselineBuild:314,baselineVersion:'2.10.14',baselineSha256:'7e3fbee87d2206bc0dcb4b552c05c2b852d301d95c2cb0477a639139a21dcbd8'}))
