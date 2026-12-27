import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read = path => fs.readFileSync(path, 'utf8')

test('bill calculator saves only after user input, uses matched consumption bounds and dashboard rate in copy', () => {
  const src=read('src/components/BillCalculator.jsx')
  assert.match(src,/if\(!hasUserInput\)return/)
  assert.match(src,/const maxKwh=5000/)
  assert.match(src,/type="range" min="0" max=\{maxKwh\}/)
  assert.match(src,/type="number" min="0" max=\{maxKwh\}/)
  assert.match(src,/سعر موحد \$\{kodiRate\}/)
})
test('transit expense rejects invalid values and never silently truncates history', () => {
  const src=read('src/components/Transit.jsx')
  assert.match(src,/!Number\.isFinite\(amount\)\|\|amount<0/)
  assert.ok(!src.includes('.slice(0,40)'))
})
test('assistant waits for a confirmed server deletion and surfaces copy/delete failure', () => {
  const src=read('src/components/AiAssistant.jsx')
  assert.match(src,/if \(!response\.ok\) throw/)
  assert.match(src,/if \(data\?\.ok !== true \|\| user !== auth\.currentUser\) throw/)
  assert.match(src,/if \(data\.hasMore !== false\)/)
  assert.match(src,/Could not confirm deletion/)
  assert.match(src,/Could not copy this answer/)
  assert.match(src,/notice&&<p role="status"/)
})
test('profile and global search avoid misleading success or silent school-directory gaps', () => {
  const app=read('src/App.jsx'),search=read('src/components/GlobalSearch.jsx'),landing=read('src/site/SiteLanding.jsx')
  assert.ok(!app.includes('جرّب تنبيه الصلاة بعد 5 ثواني'))
  assert.match(search,/foldSearchText\(q\)\.length < 2/)
  assert.match(search,/School directory could not be loaded/)
  assert.match(landing,/const dlUrl = androidRelease\?\.apkUrl \|\| APK_URL/)
})
test('known-copy corrections stay explicit', () => {
  const plural=read('src/utils/arPlural.js'),onboarding=read('src/components/FirstRunPermissions.jsx'),community=read('src/components/Community.jsx')
  assert.match(plural,/many: 'نوعًا'/)
  assert.match(onboarding,/ده يقلل احتمال تأخير/)
  assert.ok(!community.includes('toggleMute'))
})
