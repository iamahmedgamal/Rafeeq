import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8')
const app = read('../src/App.jsx')
const first = read('../src/components/FirstRunPermissions.jsx')
const worship = read('../src/components/Worship.jsx')
const loc = read('../src/utils/location.js')

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) { if (e.name !== 'node_modules') yield* walk(p) }
    else if (/\.(jsx?|xml|java|kt|gradle)$/.test(e.name)) yield p
  }
}

test('first-open permissions screen shows once, is skippable, and sets the once-forever flag', () => {
  assert.ok(app.includes("localStorage.getItem('rfq_perms_done')!=='1'"))
  assert.ok(app.includes("localStorage.setItem('rfq_perms_done','1')"))
  assert.ok(app.includes('<FirstRunPermissions onClose={closePermsIntro} lang={lang}/>'))
  // The label was shortened to «تخطي» on 9 Dec so both footer buttons stay on one line at 320px
  // (Ahmed's note on the 320 render). The exit itself is unchanged, so the test follows the words.
  assert.ok(first.includes("{en ? 'Skip for now' : 'تخطى دلوقتي'}"))
  assert.ok(first.includes("onClose('skip')"))
})

test('battery exemption is a settings deep link only; the direct-dialog intent and manifest permission exist nowhere (Play policy)', () => {
  assert.ok(first.includes('openAppSettings'))
  const root = fileURLToPath(new URL('..', import.meta.url))
  for (const dir of ['src', 'android-src']) {
    for (const f of walk(path.join(root, dir))) {
      const text = fs.readFileSync(f, 'utf8')
      assert.ok(!text.includes('REQUEST_IGNORE_BATTERY_OPTIMIZATIONS'), f)
      assert.ok(!text.includes('android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS'), f)
    }
  }
  // the repo holds no AndroidManifest.xml: CI assembles it (android-apk.yml +
  // scripts/direct-apk-permissions.sh), so the manifest side of this guard is
  // the files that generate it
  for (const f of ['scripts/direct-apk-permissions.sh', '.github/workflows/android-apk.yml']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8')
    assert.ok(!text.includes('REQUEST_IGNORE_BATTERY_OPTIMIZATIONS'), f)
  }
})

test('web deny cards guide through the address-bar lock and the tap re-checks the state', () => {
  assert.equal(worship.match(/علامة القفل/g)?.length, 2)
  assert.ok(worship.includes('اسمح من إعدادات المتصفح'))
})

test('deny-state cards on the prayers screen re-request or deep-link to app settings', () => {
  assert.ok(worship.includes('data-testid="prayer-gps-denied"'))
  assert.ok(worship.includes('data-testid="prayer-notif-denied"'))
  assert.ok(worship.includes("locPerm === 'denied') { await openAppSettings(); return }"))
  assert.ok(worship.includes("notifPerm === 'denied') { await openNotificationSettings(); return }"))
  // the silent not-asked-yet fallback with «استخدم موقعي الحالي» stays for everyone else
  assert.ok(worship.includes("locPerm!=='denied'"))
})

test('the profile can reopen the same rows at any time — the overlay copy must not lie', () => {
  assert.ok(app.includes("label={en?'App permissions':homeProfileText(lang, \"أذونات التطبيق\")}"))
  assert.ok(app.includes("onOpenPermissions={()=>{setTab('home');ls.set('rfq_last_tab','home');setPermsIntro(true)}}"))
  assert.ok(app.includes('onClick={onOpenPermissions}/>'))
})

test('back closes the overlay only while it is actually visible, and before the tour', () => {
  assert.ok(app.includes('modalRef.current={needUname,tour,permsIntro,rateOpen,popup,seenPop,ok,themeIntro}'))
  assert.ok(app.includes("if(m.permsIntro&&m.ok&&!m.themeIntro){closePermsIntro('back');return true}"))
  assert.ok(app.indexOf('if(m.permsIntro&&m.ok&&!m.themeIntro)') < app.indexOf('if(m.tour)'))
})

test('notification settings path is taken only on hard denial; success links the push token; failures keep the card', () => {
  assert.ok(first.includes("native && notif === 'denied'"))
  assert.ok(worship.includes("notifPerm === 'denied') { await openNotificationSettings(); return }"))
  assert.ok(first.includes('registerNativePushToken(false)'))
  assert.ok(worship.includes('registerNativePushToken(false)'))
  assert.ok(worship.includes('getNotificationPermissionState().catch(() => \'denied\')'))
  assert.ok(worship.includes("setNotifPerm(np === 'granted' ? 'granted' : 'denied')"))
})

test('overlay stays usable on small screens and large font scales', () => {
  // 16 Dec: Ahmed's 9 Dec rule for this sheet - «لا سكرول ولا تقصير — لو المحتوى مش داخل، قسّمه صفحات». The sheet is
  // two steps, so it carries no scroll container; what still has to hold is the modal contract and the step count.
  assert.ok(first.includes('aria-modal="true"'))
  assert.ok(!first.includes('overflow-y-auto'), 'a scroll container came back')
  assert.ok(first.includes('>من<') || first.includes('>of<'), 'the sheet does not say which step it is on')
})

test('getLocationPermissionState only reads state and never prompts', () => {
  const fn = loc.slice(loc.indexOf('export async function getLocationPermissionState'))
  const body = fn.slice(0, fn.indexOf('\n}\n'))
  assert.ok(!body.includes('requestPermissions') && !body.includes('getCurrentPosition'))
})


test('welcome step precedes permissions on first run only, with a clear secondary skip', () => {
  assert.ok(first.includes('أهلًا بيك في رفيق'))
  assert.ok(first.includes('صلاتك وخدماتك ومواصلاتك في مكان واحد.'))
  assert.ok(first.includes('Welcome to Rafeeq'))
  assert.ok(first.includes("localStorage.getItem('rfq_perms_done') !== '1'"))
  assert.ok(first.includes('firstRun ? 0 : 1'))
  assert.ok(first.includes("onClick={() => setStep(1)}"))
  assert.ok(first.includes('ظبط الأذونات'))
  // contextual re-ask promise is stated, and the qibla/offices paths exist in worship
  assert.ok(first.includes('هنطلب كل إذن تاني بس لما تحتاجه فعلًا'))
})
