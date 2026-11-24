import {readFileSync,writeFileSync} from 'node:fs'
const [input,output]=process.argv.slice(2)
const plan=JSON.parse(readFileSync(input,'utf8'))
if(plan.build!==314||plan.version!=='2.10.14')throw Error('Private313 upgrade gate expects first-five2.10.14/314')
writeFileSync(output,JSON.stringify({...plan,baselineBuild:313,baselineVersion:'2.10.14',baselineSha256:'21f2058937d890ed53c380e4088ef146096241f12ec30d49a95a92f2deab123e'}))
