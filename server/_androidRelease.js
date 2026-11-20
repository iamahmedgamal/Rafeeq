const github = 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/'
const latest = 'https://api.github.com/repos/iamahmedgamal/Rafeeq-eg/releases/latest'
const signer = '8bb2c35b779b56aa6c1957831ab12ed11aef40865dfeb79294f942cdb3d53c73'
const baseline = { version:'2.8.0', build:280, apkSha256:'abb11907ff9e7971ed9d600fd7941ca260d625a65d1f55cc1d766b68e5066ea5', packageName:'eg.rafeeq.app', signer }

export async function publishedAndroidRelease(fetcher=fetch) {
  const options={signal:AbortSignal.timeout(3500)}
  const response=await fetcher(latest,options)
  if(!response.ok)return null
  const release=await response.json()
  const tag=release.tag_name
  if(!/^v\d+\.\d+\.\d+$/.test(tag)||release.draft||release.prerelease)return null
  const root=github+tag+'/'
  const assets=Array.isArray(release.assets)?release.assets:[]
  const apkUrl=root+'rafeeq.apk'
  const apk=assets.find(row=>row.name==='rafeeq.apk'&&row.browser_download_url===apkUrl&&row.state==='uploaded')
  if(!apk||!/^[1-9]\d*$/.test(String(apk.size)))return null
  if(tag==='v'+baseline.version&&apk.digest==='sha256:'+baseline.apkSha256)return {...baseline,apkUrl}
  const metadataUrl=root+'android-release.json'
  if(!assets.some(row=>row.name==='android-release.json'&&row.browser_download_url===metadataUrl&&row.state==='uploaded'&&row.size<8192))return null
  const metadata=await fetcher(metadataUrl,options)
  if(!metadata.ok)return null
  const record=await metadata.json()
  if(record.packageName!==baseline.packageName||record.signer!==signer||
    record.version!==tag.slice(1)||!Number.isInteger(record.build)||record.build<=baseline.build||
    !/^[a-f0-9]{64}$/.test(record.apkSha256)||apk.digest!=='sha256:'+record.apkSha256)return null
  const {version,build,packageName,apkSha256}=record
  return {version,build,packageName,apkSha256,signer,apkUrl,...(typeof record.notes==='string'?{notes:record.notes.slice(0,4000)}:{})}
}

export async function handleAndroidRelease(res) {
  try {
    const release=await publishedAndroidRelease()
    if(release){
      res.setHeader('Cache-Control','public, s-maxage=60')
      return res.status(200).json(release)
    }
  }catch{}
  res.setHeader('Cache-Control','no-store')
  return res.status(503).json({error:'Published Android release could not be verified'})
}
