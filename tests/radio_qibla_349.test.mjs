import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')

test('Qibla card is not shipped (no live compass proven on a device)', () => {
  assert.ok(!fs.existsSync(new URL('../src/components/QiblaCard.jsx', import.meta.url)))
  assert.ok(!read('src/components/Worship.jsx').includes('QiblaCard'))
})

test('radio: native start resets the shared state and the page ignores a stale failed read', () => {
  const plugin = read('android-src/eg/rafeeq/app/MediaNotifPlugin.java')
  assert.match(plugin, /radioStatus = "loading"/)
  assert.match(plugin, /state\.put\("detail"/)
  const w = read('src/components/Worship.jsx')
  assert.match(w, /sawActive/)
  assert.match(w, /radioDetailRef/)
  const svc = read('android-src/eg/rafeeq/app/RafeeqAudioService.java')
  for (const k of ['prepare_timeout', 'mp_error:', 'resolve:', '"stall"']) assert.ok(svc.includes(k), k)
})

test('Play flavour hides donation links; AI answers have an in-app report; AAB check is wired', () => {
  const app = read('src/App.jsx')
  assert.match(app, /\{!IS_PLAY_BUILD&&<SupportChoiceDialog/)
  assert.match(app, /\{!IS_PLAY_BUILD&&<>\s*\n\s*<p className="mb-3 flex items-start gap-2/)
  assert.ok(!read('src/components/AiAssistant.jsx').includes('mailto:rafeeqapp'))
  assert.match(read('src/components/AiAssistant.jsx'), /report_answer/)
  assert.match(read('api/ai.js'), /action === 'report_answer'/)
  assert.match(read('scripts/build-play-aab.sh'), /verify-aab-contents\.sh/)
  assert.match(read('api/account.js'), /'pointsLedger'/)
})

test('notification sheet has quiet-hours pickers and a DND settings button', () => {
  const app = read('src/App.jsx')
  assert.match(app, /type="time" value=\{qh\.from/)
  assert.match(app, /type="time" value=\{qh\.to/)
  assert.match(app, /تجاوز عدم الإزعاج/)
})

test('prayer screen shows the visible method line, not a verified claim', () => {
  const src = fs.readFileSync('src/components/Worship.jsx', 'utf8')
  // One source of truth for the method: both the method line and the sources block read methodPhrase,
  // which names the provider's method for the person's place and only falls back to the Egyptian authority.
  assert.match(src, /const methodPhrase = prayerMethodLabel\(prayers\?\.method\) \|\| \(prayers\?\.locationIsGps \? '[^']*' : 'الهيئة المصرية العامة للمساحة'\)/)
  assert.match(src, /prayer-method-line[\s\S]{0,200}\{methodPhrase\}/)
  assert.equal((src.match(/\{methodPhrase\}/g) || []).length, 2, 'method line and sources block read one phrase')
  assert.doesNotMatch(src, /تم التحقق من المواقيت/)
})

test('experimental Media3 radio path falls back to MediaPlayer before audio starts', () => {
  const svc = read('android-src/eg/rafeeq/app/RafeeqAudioService.java')
  assert.match(svc, /if \(liveStream && !exoDisabled && startExo\(finalUrl\)\) return;/)
  assert.match(svc, /"https" \+ current\.substring\(4\)/)
  assert.match(svc, /trace\("exo_err:"/)
  assert.match(svc, /exoDisabled = true;[\s\S]{0,120}startUrl\(url\)/)
  assert.match(svc, /ACT_PAUSE_ONLY/)
  assert.match(read('android-src/eg/rafeeq/app/MediaNotifPlugin.java'), /pauseNative/)
  assert.match(read('src/components/Worship.jsx'), /pauseNative\(\)/)
  assert.match(svc, /if \(!exoStarted\) exoFallback\(exoUrl\)/)
  assert.match(svc, /exo_start_timeout/)
  assert.match(svc, /catch \(Throwable t\)[\s\S]{0,160}exoDisabled = true;[\s\S]{0,40}return false;/)
  assert.match(read('.github/workflows/android-apk.yml'), /androidx\.media3:media3-exoplayer:1\.3\.1/)
})

test('radio 354: native wait up to 15 s while loading, web pause keeps the notification', () => {
  const w = read('src/components/Worship.jsx')
  assert.match(w, /setTimeout\(\(\) => finish\(false\), 15000\)/)
  assert.match(w, /r\?\.state !== 'loading'/)
  assert.match(w, /const pauseWebRadio = /)
  assert.match(w, /syncMediaPlaybackNotif\(false, '', '', '', \[\], false, true\)/)
  assert.doesNotMatch(w, /data-testid="radio-timing"/) // diagnostic line hidden from users (Ahmed 29/11 7:42)
  assert.match(read('android-src/eg/rafeeq/app/MediaNotifPlugin.java'), /paused \? android\.R\.drawable\.ic_media_play/)
  assert.match(read('android-src/eg/rafeeq/app/RafeeqAudioService.java'), /trace\("mp_prepared"\)[\s\S]*trace\("exo_ready"\)/)
})

test('radio 355: notification Stop pauses and keeps the notification (plugin and service)', () => {
  const pl = read('android-src/eg/rafeeq/app/MediaNotifPlugin.java')
  assert.doesNotMatch(pl, /nm\.cancel\(NOTIF_ID\)[\s\S]{0,10}else if \(ACT_TOGGLE/)
  assert.match(pl, /onStop\(\) \{ emitAction\("pause"\)/)
  assert.doesNotMatch(pl + read('android-src/eg/rafeeq/app/RafeeqAudioService.java'), /"إغلاق"/)
  assert.match(read('src/components/Worship.jsx'), /ev\?\.action === 'pause' && radioRef/)
})

test('bus list: search title has no dangling arrow', () => {
  // Re-pinned 06/12/2026 with the C5 search fix. Before: the title was a two-way ternary on x.to, so a
  // row with no from/to printed «M5: undefined». After: the arrow is built only when both ends exist and
  // the row falls back to its route string. The guarantee this test exists for - an arrow never appears
  // without a destination - is unchanged, and tests/globalSearchBusTitle.test.mjs now also asserts it
  // from the built index rather than from the source text.
  assert.match(read('src/utils/globalSearch.js'), /busFrom && busTo \? `\$\{x\.no\}: \$\{busFrom\} ← \$\{busTo\}`/)
  assert.doesNotMatch(read('src/utils/globalSearch.js'), /← \$\{x\.to\}` : `/)
})
