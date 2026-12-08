import { isStoredUsername } from '../src/utils/usernames.js'
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { fromFsDoc, isSafeId } from './_firebaseAdmin.js'

const PAGE_SIZE = 100
const keyFor = secret => createHash('sha256').update('rfq:leaderboard:').update(secret).digest()

function wrap(state, secret, scope) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', keyFor(secret), iv)
  cipher.setAAD(Buffer.from(scope))
  const bytes = Buffer.concat([cipher.update(JSON.stringify(state)), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), bytes]).toString('base64url')
}

function unwrap(token, secret, scope, now) {
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{40,900}$/.test(token)) return null
  try {
    const bytes = Buffer.from(token, 'base64url')
    const decipher = createDecipheriv('aes-256-gcm', keyFor(secret), bytes.subarray(0,12))
    decipher.setAAD(Buffer.from(scope))
    decipher.setAuthTag(bytes.subarray(12,28))
    const state = JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]))
    if (!isSafeId(state.id) || !Number.isSafeInteger(state.xp) || state.xp<=0 || !Number.isInteger(state.shown) ||
        state.shown<0 || state.shown>=10 || !Number.isFinite(Date.parse(state.readTime)) ||
        now-Date.parse(state.readTime)>5*60_000) return null
    return state
  } catch { return null }
}

export async function leaderboardPage({base,root,headers,uid,month,secret,cursor,now}) {
  const parent=month?`/pointsMonths/${month}`:''
  const collectionId=month?'members':'pointsBalances'
  const scope=uid+':'+(month||'all')
  const state=cursor?unwrap(cursor,secret,scope,now):null
  if(cursor&&!state)return {error:'انتهت صفحة الترتيب. افتح الترتيب من البداية.'}
  const send=async (suffix,body)=>{
    const response=await fetch(base+suffix,{method:'POST',headers,body:JSON.stringify(body)})
    if(!response.ok)throw new Error('Firestore leaderboard read failed')
    return response.json()
  }
  const structuredQuery={
    from:[{collectionId}],
    where:{fieldFilter:{field:{fieldPath:'reputationXp'},op:'GREATER_THAN',value:{integerValue:'0'}}},
    orderBy:['reputationXp','__name__'].map(fieldPath=>({field:{fieldPath},direction:'DESCENDING'})),
    limit:PAGE_SIZE
  }
  if(state)structuredQuery.startAt={before:false,values:[
    {integerValue:String(state.xp)}, {referenceValue:`${root}${parent}/${collectionId}/${state.id}`}
  ]}
  const response=await send(parent+':runQuery',{structuredQuery,...(state?{readTime:state.readTime}:{})})
  const readTime=state?.readTime||response[0]?.readTime
  const rows=response.filter(row=>row.document).map(({document})=>({id:document.name.split('/').at(-1),xp:fromFsDoc(document).reputationXp}))
  const batch=async(collection,ids)=>{
    if(!ids.length)return new Map()
    const payload=await send(':batchGet',{documents:ids.map(id=>`${root}/${collection}/${id}`)})
    return new Map(payload.filter(row=>row.found).map(({found})=>[found.name.split('/').at(-1),fromFsDoc(found)]))
  }
  const preferences=await batch('leaderboardPreferences',rows.map(row=>row.id))
  const profiles=await batch('communityProfiles',rows.filter(row=>preferences.get(row.id)?.visible===true).map(row=>row.id))
  const moderation=await batch('communityModeration',[...profiles.keys()])
  const placed=[]
  const shown=state?.shown||0
  for(const row of rows){
    const profile=profiles.get(row.id)
    if(profile&&!profile.banned&&moderation.get(row.id)?.mode!=='ban'&&isStoredUsername(profile.username)){
      placed.push({name:profile.username,xp:row.xp})
      if(shown+placed.length===10)break
    }
  }
  const last=rows.at(-1)
  const next=last&&rows.length===PAGE_SIZE&&shown+placed.length<10
    ?wrap({...last,shown:shown+placed.length,readTime},secret,scope):null
  return {rows:placed,next}
}
