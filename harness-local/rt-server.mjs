import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { generateKeyPairSync } from 'node:crypto'
const AUTH='127.0.0.1:9099',FS='127.0.0.1:8085',P='rafeeq-22196',ROOT='/tmp/dist-emu'
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({ project_id: P, client_email: 'local@test.invalid', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) })
process.env.FIREBASE_WEB_API_KEY='demo'
const realFetch=globalThis.fetch
globalThis.fetch=(url,init={})=>{const u=String(url)
 if(u.startsWith('https://oauth2.googleapis.com/token'))return Promise.resolve(Response.json({access_token:'owner',expires_in:3600}))
 if(u.startsWith('https://identitytoolkit.googleapis.com/'))return realFetch(u.replace('https://identitytoolkit.googleapis.com',`http://${AUTH}/identitytoolkit.googleapis.com`),init)
 if(u.startsWith('https://firestore.googleapis.com/'))return realFetch(u.replace('https://firestore.googleapis.com',`http://${FS}`),init)
 if(/googleapis\.com|google\.com/.test(u))throw new Error('external '+u)
 return realFetch(url,init)}
const { default: handler } = await import('/downloads/rafeeq-successor/api/transit.js')
const { default: commHandler } = await import('/downloads/rafeeq-successor/api/community.js')
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.svg':'image/svg+xml','.webmanifest':'application/json'}
http.createServer(async(req,res)=>{ if(req.url.startsWith('/api'))console.log('REQ',req.method,req.url);
 if(req.url.startsWith('/api/transit')||req.url.startsWith('/api/community')){const H=req.url.startsWith('/api/community')?commHandler:handler;
  let b='';for await(const c of req)b+=c
  const r2={method:req.method,headers:req.headers,body:b?JSON.parse(b):{}}
  const r3={setHeader:(k,v)=>res.setHeader(k,v),getHeader:()=>undefined,status(c){res.statusCode=c;return this},json(o){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(o));return this},end(){res.end();return this}}
  try{await H(r2,r3)}catch(e){res.statusCode=500;res.end(String(e))}
  return}
 let p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));if(p.endsWith('/'))p+='index.html'
 if(!fs.existsSync(p)||fs.statSync(p).isDirectory())p=path.join(ROOT,'index.html')
 res.setHeader('Content-Type',types[path.extname(p)]||'application/octet-stream');res.end(fs.readFileSync(p))
}).listen(8803,()=>console.log('listening'))
