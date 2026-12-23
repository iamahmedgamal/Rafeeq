import { BUILTIN } from './src/data/services.js'
for (const id of ['ration-card','ration-card-service']) {
  const s = BUILTIN.find(x=>x.id===id)
  console.log('=====', id, Object.keys(s).join(','))
  for (const [k,v] of Object.entries(s)) {
    if (typeof v === 'string' && v.length) console.log(`-- ${k}: ${JSON.stringify(v)}`)
    else if (Array.isArray(v)) console.log(`-- ${k}[${v.length}]: ${JSON.stringify(v).slice(0,500)}`)
  }
}
