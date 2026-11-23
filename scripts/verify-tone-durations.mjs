import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
const rows=[]
for(let i=1;i<=6;i++){
 const path=`public/audio/rafeeq_tone_${i}.mp3`
 const duration=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',path],{encoding:'utf8'}).trim())
 if(!Number.isFinite(duration)||duration<0.6||duration>1.1)throw Error(`Tone${i} outside short notification bound: ${duration}`)
 rows.push({id:`tone${i}`,path,duration,sha256:createHash('sha256').update(readFileSync(path)).digest('hex')})
}
console.log(JSON.stringify(rows,null,2))
