import {emptyState,gateDecision} from './gate.js'

// Private singleton SQLite Durable Object. Every admission is a synchronous durable transaction.
export class TrainCrowdGate{
  constructor(ctx){this.ctx=ctx;this.sql=ctx.storage.sql
    this.sql.exec('CREATE TABLE IF NOT EXISTS pilot_state (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)')}
  async fetch(request){
    if(request.method!=='POST')return new Response(null,{status:405})
    const action=({'/pilot':'pilot','/cleanup':'cleanup','/cleanup-ok':'cleanup_ok'})[new URL(request.url).pathname]
    if(!action)return new Response(null,{status:404})
    try{
      const ticket=action==='cleanup'?crypto.randomUUID():action==='cleanup_ok'?(request.headers.get('x-cleanup-ticket')||''):''
      const result=this.ctx.storage.transactionSync(()=>{
        const row=[...this.sql.exec('SELECT payload FROM pilot_state WHERE id=1')][0]
        const decision=gateDecision(row?JSON.parse(row.payload):emptyState(),action,Date.now(),ticket)
        if(decision.ok)this.sql.exec('INSERT INTO pilot_state (id,payload) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload',JSON.stringify(decision.state))
        return {ok:decision.ok===true,code:decision.code,ticket:decision.ticket}
      })
      return Response.json(result,{status:result.ok?200:result.code==='limit'?429:503})
    }catch{return Response.json({ok:false,code:'unavailable'},{status:503})}
  }
}
export default{
  fetch(){return new Response(null,{status:404})},
  async scheduled(_event,env){
    if(env.TRAIN_CROWD_CLEANUP_ENABLED!=='1')return
    if(typeof env.CRON_SECRET!=='string'||env.CRON_SECRET.length<24||env.API_BASE!=='https://rafeeq-eg.pages.dev')throw Error('cleanup not configured')
    const r=await fetch(env.API_BASE+'/api/transit',{method:'POST',redirect:'error',
      headers:{authorization:'Bearer '+env.CRON_SECRET,'content-type':'application/json'},
      body:JSON.stringify({action:'train_crowd_cleanup'})})
    if(!r.ok)throw Error('crowd cleanup unavailable')
    const result=await r.json()
    if(result.ok!==true||result.backlog===true)throw Error('crowd cleanup incomplete')
  }
}
