// Offline structural gate. It cannot certify live sources, Play declarations, signing or policy approval.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'
import { serviceVisible } from '../src/utils/playContent.js'
import { serviceOfficialLinks } from '../src/utils/officialLinks.js'
const read=f=>fs.readFileSync(f,'utf8')
const pkg=JSON.parse(read('package.json')), lock=JSON.parse(read('package-lock.json')), ver=JSON.parse(read('public/version.json'))
assert.equal(pkg.version,ver.version);assert.equal(lock.version,ver.version);assert.equal(lock.packages[''].version,ver.version)
assert.equal(pkg.buildNumber,ver.build);assert.equal(lock.buildNumber,ver.build)
assert.ok(read('public/sw.js').includes(`rafeeq-v${ver.version.split('.')[0]}_${ver.build}-app`))
for(const lang of ['ar','en']){
  const full=read(`docs/play-store/full-description-${lang}.txt`).trim(),short=read(`docs/play-store/short-description-${lang}.txt`).trim(),title=read(`docs/play-store/title-${lang}.txt`).trim()
  assert.ok([...full].length<=4000&&[...short].length<=80&&[...title].length<=30,`${lang}: listing limit`)
  assert.ok((lang==='ar'?/مستقل وغير حكومي/:/independent Egyptian app/i).test(full.slice(0,350)),`${lang}: missing prominent disclaimer`)
  assert.ok((full.match(/https:\/\//g)||[]).length>=8,`${lang}: missing sources`)
  assert.ok(full.includes('/official-sources-play.html'))
  assert.doesNotMatch(full,/التطعيمات|الأدوية|قسم الأسرة|vaccination|medication|family hub/i)
}
const rows=BUILTIN.filter(row=>serviceVisible(row,false))
// A record whose only URLs are a bare root now says "no published page" instead of linking a homepage. The list is
// pinned, so a record that loses its page by accident still fails this gate.
const NO_PAGE=['smart-electricity-meter']
const missing=rows.filter(row=>!Object.values(serviceOfficialLinks(row)).some(Boolean)).map(row=>row.id).sort()
assert.deepEqual(missing,[...NO_PAGE].sort(),'Play catalogue records without a visible source')
const wn=[read('docs/play-store/whatsnew-ar.txt'),read('docs/play-store/whatsnew-en.txt')].join(' ')
assert.doesNotMatch(wn,/صح|أسرة|قراءات|طوارئ|مقاطعة|health|family|reading|QR|boycott/i,'whatsnew must stay generic')
for(const f of ['privacy-play.html','delete-account-play.html','official-sources-play.html'])assert.ok(fs.statSync('public/'+f).size>0)
assert.ok(read('src/RafeeqRoot.jsx').includes('LANDING_ONLY || PLAY_BUILD ? null'))
console.log(`Play source preflight OK: ${rows.length} catalogue records; listing and versions synchronized. Live validation still required.`)
