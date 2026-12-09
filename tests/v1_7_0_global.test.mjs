import test from 'node:test'
import { REL, SW_CACHE } from './_release.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { APP_THEMES, AVATARS, getAvatarById } from '../src/utils/communityProfile.js'
import { buildEveryAyahUrls, EVERYAYAH_FOLDERS, RECITERS, TAFSIR_EDITIONS } from '../src/data/worship.js'
import { cropMushafSvg, isValidMushafSvg, mushafCacheKeyUrl, mushafPngUrl } from '../src/utils/mushafCache.js'
import { LRT_AND_MONORAIL, METRO_SUBSCRIPTIONS, solveBrtRoute, solveLrtOrMonorailRoute, TRAIN_CLASSES, TRAIN_STATIONS, TRAINS } from '../src/data/transit.js'
import { FAMILY_VACCINES, PARENTING_QA } from '../src/data/family.js'
import { CURATED_TRAIN_EXTRACTS, CURATED_TRANSIT_EXTRACTS, extractStructuredWebItems, VERIFIED_SOURCES } from '../api/radar.js'
import { APP_TONES, LEGACY_NOTIFICATION_CHANNELS, PRAYER_VOICES } from '../src/utils/notificationPrefs.js'

test('V1.7.0 Global Release: version 1.7.0 / build 180 & restored GitHub Actions workflow', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
  const ver = JSON.parse(fs.readFileSync('public/version.json', 'utf8'))
  assert.equal(pkg.version, REL.version)
  assert.equal(ver.version, REL.version)
  assert.equal(ver.build, REL.build)
  assert.ok(fs.existsSync('.github/workflows/android-apk.yml'))
  assert.ok(fs.existsSync('.eslintrc.json'))
  assert.ok(fs.existsSync('.gitignore'))
  assert.ok(fs.existsSync('.env.example'))
})

test('V1.7.0 Mushaf fixes: non-clipping viewBox padding, PNG/SVG MIME separation, EveryAyah verse URLs, and Tafsir editions', () => {
  const sampleSvg = '<svg viewBox="0 0 1000 1500"><path d="M0 0"/></svg>'
  const cropped = cropMushafSvg(sampleSvg)
  assert.ok(cropped.includes('viewBox="-18.0 -22.5 1036.0 1545.0"'))
  // The crop rewrites the viewBox and nothing else. Adding preserveAspectRatio here is what broke every real
  // page: the real roots already carry it, a repeated attribute makes the SVG unparseable, and the reader fell
  // back to the raw CDN file. mushafPageCentred.test.mjs holds the general rule; this is the V1.7.0 sample.
  assert.ok(!cropped.includes('preserveAspectRatio'))
  assert.equal(isValidMushafSvg('invalid binary png string'), false)
  assert.ok(mushafCacheKeyUrl(2).includes('002.svg?v=170'))
  assert.equal(mushafPngUrl(1), 'https://cdn.islamic.network/quran/images/high-resolution/page001.png')

    // Floor, not an exact count: this list grows when we add real data, and an exact number
  // makes the suite red for the best possible reason. (Count sweep, 2026-12-06.)
  assert.ok(RECITERS.length >= 8, 'reciters: ' + RECITERS.length)
  // 9 Dec, mushaf 0003: the curated table is 39 entries now, one folder each. A floor is the intended assertion
  // for a list that grows with real data, same as RECITERS above, not an exact number.
  assert.ok(Object.keys(EVERYAYAH_FOLDERS).length >= 8, 'everyayah folders: ' + Object.keys(EVERYAYAH_FOLDERS).length)
  const urls = buildEveryAyahUrls('ar.husary', 2, 256)
  assert.equal(urls[0], 'https://everyayah.com/data/Husary_128kbps/002256.mp3')
  assert.equal(urls[1], 'https://mirrors.quranicaudio.com/everyayah/Husary_128kbps/002256.mp3')
  assert.ok(TAFSIR_EDITIONS.some(e => e.id === 'ar.muyassar'))
  assert.ok(TAFSIR_EDITIONS.some(e => e.id === 'ar.jalalayn'))

  const worshipJsx = fs.readFileSync('src/components/Worship.jsx', 'utf8')
  assert.ok(worshipJsx.includes('playSpecificAyah'))
  assert.ok(worshipJsx.includes('tafsirOpen'))
  assert.ok(worshipJsx.includes('readerMode'))
})

test('V1.7.0 Transit enrichment from Eslek: 12 LRT stations, 22 East Monorail, 13 West Monorail, BRT & LRT calculators, 22 Train stations', () => {
  const lrt = LRT_AND_MONORAIL.find(x => x.id === 'lrt')
  const monoEast = LRT_AND_MONORAIL.find(x => x.id === 'monorail_east')
  const monoWest = LRT_AND_MONORAIL.find(x => x.id === 'monorail_west')
  assert.equal(lrt.stations.length, 14)
  assert.ok(monoEast.stations.length >= 22)
  assert.equal(monoWest.stations.length, 13)

  const brtRes = solveBrtRoute('الإسكندرية الزراعي', 'عدلي منصور')
  assert.ok(brtRes && brtRes.count === 12 && brtRes.fare === 15)

  // Trips above the officially confirmed tiers show no price, never a press-derived one.
  const brtFar = solveBrtRoute('الإسكندرية الزراعي', 'صن كابيتال')
  assert.ok(brtFar && brtFar.count === 30 && brtFar.fare === null)

  const lrtRes = solveLrtOrMonorailRoute('lrt', 'عدلي منصور', 'مدينة الفنون والثقافة')
  assert.ok(lrtRes && lrtRes.count === 10 && lrtRes.fare === 20)

  assert.ok(METRO_SUBSCRIPTIONS.length >= 7)
  assert.ok(TRAIN_STATIONS.length >= 20)
  assert.ok(TRAIN_CLASSES.length >= 6)
  assert.ok(TRAINS.length >= 35)
})

test('V1.7.0 Family & Child Health enrichment from Jojo: Fever & Medicine timeline, manual medication, ongoing mode, Lab photo & Vaccine meta', () => {
  assert.ok(PARENTING_QA.length >= 30)
    // Floor, not an exact count: this list grows when we add real data, and an exact number
  // makes the suite red for the best possible reason. (Count sweep, 2026-12-06.)
  assert.ok(FAMILY_VACCINES.length >= 7, 'vaccines: ' + FAMILY_VACCINES.length)

  const famJsx = fs.readFileSync('src/components/Family.jsx', 'utf8')
  assert.ok(famJsx.includes('unifiedTimeline'))
  assert.ok(famJsx.includes('medOngoing'))
  assert.ok(famJsx.includes('medDoctor'))
  assert.ok(famJsx.includes('updateVacMeta'))
  assert.ok(famJsx.includes('handleLabPhotoPick'))
})

test('V1.7.0 Dashboard Web Data Extraction Studio & Brand Identity v2.0', () => {
  assert.ok(VERIFIED_SOURCES.some(s => s.domain === 'nat.gov.eg'))
  assert.ok(VERIFIED_SOURCES.some(s => s.domain === 'enr.gov.eg'))
  assert.ok(CURATED_TRANSIT_EXTRACTS.length >= 4)
  assert.ok(CURATED_TRAIN_EXTRACTS.length >= 4)

  const extracted = extractStructuredWebItems('<html><title>مترو القاهرة</title><body><p>تشغيل محطات جديدة بالخط الثالث لمترو الأنفاق لخدمة الركاب يومياً</p></body></html>', 'transit', 'https://www.nat.gov.eg/news')
  assert.equal(extracted.length, 1)
  assert.equal(extracted[0].isVerifiedSource, true)

    // Floor, not an exact count: this list grows when we add real data, and an exact number
  // makes the suite red for the best possible reason. (Count sweep, 2026-12-06.)
  assert.ok(APP_THEMES.length >= 13, 'themes: ' + APP_THEMES.length)
  assert.equal( getAvatarById('av_25').shape, 'nile_felucca')
  assert.equal( getAvatarById('av_26').shape, 'islamic_lantern')
  assert.equal( getAvatarById('av_29').shape, 'doctor_care')
  assert.equal(PRAYER_VOICES.Fajr.channelId, 'rafeeq_prayer_voice_fajr_v7')
  assert.equal(APP_TONES[0].channelId, 'rafeeq_family_default_v2') // custom tones removed 05/12/2026
  assert.ok(LEGACY_NOTIFICATION_CHANNELS.includes('rafeeq_prayer_voice_fajr_v4'))
})

test('transport R17/R18: LRT/monorail fares and metro pacing', async () => {
  const { solveLrtOrMonorailRoute, solveMetroRoute } = await import('../src/data/transit.js')
  const lrtShort = solveLrtOrMonorailRoute('lrt', 'عدلي منصور', 'مدينة الفنون والثقافة')
  assert.equal(lrtShort.minutes, 45)
  assert.equal(solveLrtOrMonorailRoute('monorail_west', 'x', 'y'), null)
  const m = solveMetroRoute('حلوان', 'المرج الجديدة')
  assert.ok(m && m.interchanges.length === 0 && m.minutes === 79)
})
