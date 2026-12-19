import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { qiblaCardState } from '../src/utils/qiblaCard.js'

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')

// This guard used to assert the opposite - that no qibla card exists at all - because a card could have shown
// a wrong needle. It ships now because the card draws no needle at all when there is no heading, and says why
// in the same sentence as the number. Three facts behind it: Ahmed asked for a qibla card; the no-heading
// behaviour is what made it safe to ship; and no live compass has been proven on a device yet, so the needle
// itself is unproven on hardware even though the bearing is not.
test('Qibla card ships with a bearing, and never a needle without a heading', () => {
  assert.ok(fs.existsSync(new URL('../src/components/QiblaCard.jsx', import.meta.url)), 'the card exists')
  assert.ok(read('src/components/Worship.jsx').includes('QiblaCard'), 'it sits on the prayers screen')
  const card = read('src/components/QiblaCard.jsx')
  assert.match(card, /state\.bearing/, 'it renders the bearing as a number')
  assert.match(card, /state\.mode === 'needle'/, 'the needle is conditional, never unconditional')
  const withHeading = qiblaCardState({ coordTag: '30.0444,31.2357', heading: 100, headingAt: 1000, now: 1500 })
  const without = qiblaCardState({ coordTag: '30.0444,31.2357' })
  assert.equal(withHeading.mode, 'needle')
  assert.equal(without.mode, 'no-heading')
  assert.equal(without.rotationDeg, null)
  assert.ok(without.sentenceAr.includes(`${without.bearing}°`), 'no heading still shows the angle')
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

test('donations and the support dialog are in every build; AI answers have an in-app report; AAB check is wired', () => {
  // 19 Dec 2026: the store build carries the donation block, the support dialog and the voice expense button
  // again. Only the self-update path and the manual payment methods stay out of it.
  const app = read('src/App.jsx')
  assert.ok(!app.includes('IS_PLAY_BUILD'), 'no store-build gate is left in the app shell')
  assert.match(app, /<SupportChoiceDialog/)
  assert.match(app, /href=\{INSTAPAY\}/)
  assert.match(app, /href=\{PAYPAL\}/)
  const budget = read('src/components/BudgetPanel.jsx')
  assert.ok(!budget.includes('IS_PLAY_BUILD'), 'the voice expense button is ungated')
  assert.match(budget, /onClick=\{startVoiceExpense\}/)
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
  // A method is printed as the country's only when a published body names that country for it;
  // otherwise the line says it is a default. Same single phrase feeds the line and the sources block.
  assert.match(src, /const methodPublished = Boolean\(methodCountry\) && isPublishedForCountry\(methodCountry, shownMethodId\)/)
  assert.match(src, /const methodPhrase = methodPublished \? prayerMethodLabel\(prayers\?\.method\) : wt\("افتراضية \(مفيش طريقة منشورة لبلدك عند AlAdhan\)"\)/)
  assert.match(src, /prayer-method-line[\s\S]{0,200}\{methodPhrase\}/)
  // Six now, not five: the English method line names the same phrase in its two wordings too, and
  // the device-computed sentence added on 13 Dec names the same phrase a third way
  // («محسوبة على جهازك بنفس طريقة AlAdhan») so a day worked out on the phone never claims the provider answered.
  // The rule this guards is unchanged: one phrase, every place that names the method.
  assert.equal((src.match(/\{methodPhrase\}/g) || []).length, 6, 'method line and sources block read one phrase, in the published, default and device wording')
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

test('radio 355: the shade Stop on live radio pauses and keeps the notification (service owns it)', () => {
  const pl = read('android-src/eg/rafeeq/app/MediaNotifPlugin.java')
  const svc = read('android-src/eg/rafeeq/app/RafeeqAudioService.java')
  // Re-pinned 08/12/2026: the plugin used to carry a second MediaSession whose onStop emitted 'pause'. It no
  // longer creates a session at all - two sessions are what made the lock screen flip between two players - so
  // the same guarantee now lives in the service, which owns the one session and the one notification.
  assert.doesNotMatch(pl, /new MediaSession/)
  assert.match(svc, /new MediaSession\(this, "RafeeqMediaSession"\)/)
  assert.match(svc, /onStop\(\) \{ handler\.post\(\(\) -> \{ pausedByFocusLoss = false; if \(isPlaying \|\| preparing\) pausePlayback\(\); \}\);/)
  const pause = svc.slice(svc.indexOf('private void pausePlayback'), svc.indexOf('private void resumePlayback'))
  assert.match(pause, /showNotification\(\)/, 'a paused stream keeps its notification')
  assert.match(svc, /running \? android\.R\.drawable\.ic_media_pause : android\.R\.drawable\.ic_media_play/, 'and shows a play button')
  assert.doesNotMatch(pl + svc, /"إغلاق"/)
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
