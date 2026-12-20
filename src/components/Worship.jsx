import { englishUiText } from '../utils/englishUiText.js'
import SourcesLink from './SourcesLink'
import { hijriApiToWords, remainingAr } from '../utils/dateFormat'
import { PRAYER_CITIES, prayerCityLabel, prayerTownGov, prayerTownsFor } from '../utils/prayerCities'
import { adhkarPeriodFor } from '../utils/adhkarPeriod'
import { orderAdhkarSections } from '../utils/adhkarOrder'
import { completeDhikr, dhikrRemaining, isSetComplete, resetDhikr, setProgress, stepDhikr } from '../utils/dhikrProgress'
import { motion } from '../motion/motion.js'
import { arabicCount, PAGE_COUNT } from '../utils/arabicCount'
import { SectionSwitch, EmptyState} from './ui/StateViews'
import { useModal } from '../utils/useModal'
import { deviceTimeZone, formatPrayerTime, localDateKey, prayerMethodLabel } from '../utils/prayerCalendar'
import { usePrayerTableVersion } from '../utils/usePrayerTable'
import { inferredPlace, loadPrayerSchedule, readCachedPrayerSchedule, prayerCityPreference, prayerCountryCityPreference, prayerCountryPreference, prayerLocation, readPrayerSchedule, savePrayerSchedule } from '../utils/prayerSchedule'
import { PRAYER_COUNTRIES, prayerCityNameNote } from '../data/prayerCountries'
import { isPublishedForCountry, methodScope, methodsForCountry } from '../data/prayerMethodScope'
import { countryOverride, overrideDetail } from '../utils/prayerCountryOverride'
import { HIGH_LATITUDE_RULES, dayTimesUsable, highLatitudeRuleById, readHighLatitudeRule, saveHighLatitudeRule } from '../utils/highLatitude'
import { ASR_SCHOOLS, asrSchoolById, readAsrSchool, saveAsrSchool } from '../utils/asrSchool'
import { wordsMatch } from '../utils/searchWords'
import { ayahNumber } from '../utils/digits'
import { prayerCountryCities } from '../data/prayerCountryCities'
import { syncAllWidgets } from '../utils/widgets'
import { onReconnect } from '../utils/reconnect'
import { generateDhikrCardPng, shareOrDownloadPngBlob } from '../utils/familyCard'
import ShareCardButton from './ShareCardButton'
import { prayerCardSpec } from '../utils/shareCardSpecs'
import { getCoordsIfAllowed, getCurrentCoords, getLocationPermissionState } from '../utils/location'
import { dayHijri, hijriLineForDay } from '../utils/dailyEvents'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BookOpen, Bookmark, Check, Clock, Download, Trash2, Volume2, VolumeX, RotateCcw, Search, ChevronRight, ChevronLeft, Play, Pause, Square, ArrowRight, Radio, CheckCircle2, Circle, X, Camera, ChevronDown, Sun, Moon, SunMedium } from 'lucide-react'
import { ADHKAR, ADHKAR_CATS, buildEveryAyahUrls, RECITERS, reciterHasAyahs, reciterHasSurah, SURAH_START_PAGES, SURAHS, TAFSIR_EDITIONS, WORSHIP_META, surahAudioUrls } from '../data/worship'
import {
  clearMushafCache,
  countCachedMushafPages,
  fetchAndCacheMushafPage,
  firstSurahInSvg,
  JUZ_START_PAGES,
  juzForPage,
  mushafDirectImageCandidates,
  surahForPage
} from '../utils/mushafCache'
import { allowMushafAutoDownload, getMushafRunState, mushafLinkNoteShown, startMushafRun, stopMushafRun, subscribeMushafRun } from '../utils/mushafOffline'
import { canTellLinkType, readConnection, subscribeConnection } from '../utils/mushafWifi'
import MushafLinkNote from './MushafLinkNote'
import MushafOfflineBar from './MushafOfflineBar'
import {  fastingForDay, getMonthPrayerCalendar, getDatedPrayerState } from '../utils/worshipHelpers'
import QiblaCard from './QiblaCard'
import { clearObsoleteGpsPrayerNotifications, cancelLocalNotification, getNotificationPermissionState, requestAllNotificationPermissions, scheduleCustomFamilyNotification, scheduleWorshipNotifications } from '../utils/notificationPrefs'
import { isNativeApp, openAppSettings, openNotificationSettings } from '../utils/nativeSystem'
import { registerNativePushToken } from '../firebase'
import { haptic } from '../utils/haptics'
import { markWirdRead, readWirdResume, saveAudioResume, wirdResumeLabel } from '../utils/wirdResume'
import { appendRecitationQueue, ensurePlaybackNotification, pauseRecitation, playRecitation, playSurahByAyahs, resumeRecitation, setRecitationHandlers, stopRecitation, playerState, subscribePlayer, syncWithService } from '../utils/quranPlayer'
import { listenButtonState } from '../utils/listenControls'
import { readerRestoreFromService } from '../utils/readerQueueRestore'
import { apiUrl } from '../utils/apiBase'
import { wt } from '../utils/worshipI18n.js'


// The native service owns the sound, the media session and the notification; the page only tells it what to
// play. Nothing here posts a notification of its own, so there is never a second one to blink or to linger:
// the shade shows exactly one entry, the service's, and it is updated in place on every state change.
async function syncMediaPlaybackNotif(playing, title = wt("إذاعة القرآن الكريم — القاهرة"), artist = wt("تطبيق رفيق"), streamUrl = '', alternatives = [], live = false) {
  try {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'
    }
  } catch {}
  const cap = typeof window !== 'undefined' ? window.Capacitor : null
  if (!cap?.isNativePlatform?.()) return
  const mn = cap?.Plugins?.MediaNotif
  if (!mn) return
  try {
    if (playing) {
      // Only the live stream starts the service from here: a recitation is handed over as a queue, by
      // utils/quranPlayer, in the call that begins it.
      if (streamUrl && mn.playUrl) {
        // Android 13+ draws the lock-screen controls from this notification, so its permission is asked for first.
        await ensurePlaybackNotification()
        await mn.playUrl({ url: streamUrl, title, artist, alternatives, live })
      }
    } else if (mn.stopNative) {
      await mn.stopNative()
    }
  } catch (error) {
    if (streamUrl) throw error
  }
}

// The surahs from the chosen one on, wrapping at the end, as one queue for the service. Both players use it:
// the listening screen from the surah it is on, the mushaf from the surah its page falls in.
function surahQueue(startNum, reciterId) {
  const list = []
  for (let i = 0; i < 114; i += 1) {
    const n = ((Math.max(1, Number(startNum) || 1) - 1 + i) % 114) + 1
    const name = (SURAHS.find(x => x[0] === n) || [n, wt("سورة")])[1]
    const [url, ...alternatives] = surahAudioUrls(reciterId, n)
    // A reciter with no whole-surah file contributes nothing to the queue rather than somebody else's voice.
    if (!url) continue
    list.push({ url, title: wt("سورة {name}", {name: (name)}), alternatives })
  }
  return list
}

const ls = {
  get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
}

// A snapshot that is not from a GPS fix, with neither country nor city chosen, means the times on screen are a
// fallback. The two selects must say that too, or the control says «حسب موقعي» while the banner says otherwise.
const usingFallbackLocation = (prayers, country, city) => !!prayers && !prayers.locationIsGps && !country && !city

export default function Worship({ remoteCfg = {}, initialSub = '', lang = 'ar' }) {
  const en = lang === 'en'
  const [sub, setSub] = useState(initialSub || 'prayers')
  useEffect(() => { if (initialSub) setSub(initialSub) }, [initialSub])
  useEffect(() => {
    const applyIntent = () => {
      try {
        const raw = localStorage.getItem('rfq_worship_intent')
        if (!raw) return
        localStorage.removeItem('rfq_worship_intent')
        const intent = JSON.parse(raw)
        if (intent?.sub === 'adhkar') {
          setSub('adhkar')
          if (intent.cat) setDhikrCat(intent.cat)
        } else if (intent?.sub === 'quran') {
          setSub('quran')
          if (intent.page) {
            const p = Math.min(604, Math.max(1, Number(intent.page) || 1))
            setPage(p)
            setReadingOpen(true)
          }
        } else if (intent?.sub) {
          setSub(intent.sub)
        }
      } catch {}
    }
    applyIntent()
    window.addEventListener('rfq-worship-intent', applyIntent)
    return () => window.removeEventListener('rfq-worship-intent', applyIntent)
  }, [])
  const [lastPage, setLastPage] = useState(() => { const n = Number(ls.get('rafeeq_last_mushaf_page')); return n >= 1 && n <= 604 ? n : 1 })
  const [lastSurah, setLastSurah] = useState(() => ls.get('rafeeq_last_mushaf_surah') || { num: 1, name: wt("الفاتحة") })
  const [bookmarks, setBookmarks] = useState(() => { const b = ls.get('rafeeq_mushaf_bookmarks'); return Array.isArray(b) ? b : [] })
  const [readingOpen, setReadingOpen] = useState(false)
  const [readerControls, setReaderControls] = useState(true)
  // The mushaf opens dark unless the person chose otherwise: a white page at night is the complaint
  // that started this, so «day» is now a choice and not the default. The old night flag still counts
  // when it was set to 0 by hand.
  const [readerMode, setReaderMode] = useState(() => {
    const saved = ls.get('rafeeq_mushaf_mode')
    if (saved === 'day' || saved === 'sepia' || saved === 'night') return saved
    return ls.get('rafeeq_mushaf_night') === '0' ? 'day' : 'night'
  })
  const readerNight = readerMode === 'night'
  // The page's own light, from his voice note: the night filter gave one fixed level and nothing else. 60% to
  // 130%, kept on the device, applied to the page image only.
  const [readerBright, setReaderBright] = useState(() => {
    const saved = Number(ls.get('rafeeq_mushaf_bright'))
    return saved >= 60 && saved <= 130 ? saved : 100
  })
  const setBrightness = value => {
    const next = Math.max(60, Math.min(130, Math.round(Number(value) / 5) * 5))
    setReaderBright(next)
    ls.set('rafeeq_mushaf_bright', next)
  }
  const [appDark, setAppDark] = useState(() => typeof document !== 'undefined' && document.documentElement.classList.contains('dark'))
  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const root = document.documentElement
    const read = () => setAppDark(root.classList.contains('dark'))
    read()
    const mo = new MutationObserver(read)
    mo.observe(root, { attributes: true, attributeFilter: ['class'] })
    return () => mo.disconnect()
  }, [])
  const [page, setPage] = useState(() => { const n = Number(ls.get('rafeeq_last_mushaf_page')); return n >= 1 && n <= 604 ? n : 1 })
  const [pageMeta, setPageMeta] = useState(null)
  const [topSurah, setTopSurah] = useState(0)
  // The reading surface scrolls on its own once the page is taller than the screen, so a page turn has to put it
  // back at the top: the next page must start where its text starts, not where the last one left off.
  const readerScrollRef = useRef(null)
  const readerBarRef = useRef(null)
  // The bottom bar is a fixed overlay, so the scroller has to reserve its real height or the last line of the page
  // sits under the bar with nothing left to scroll. That height is not a constant: on a 360px screen the reserve was
  // 144px while the bar measured 339px with the ayah grid open, so the last line was cut and unreachable. Measure it.
  const [readerBarH, setReaderBarH] = useState(0)
  useEffect(() => {
    const el = readerBarRef.current
    if (!el || !readerControls) { setReaderBarH(0); return }
    const measure = () => setReaderBarH(Math.ceil(el.getBoundingClientRect().height))
    measure()
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    if (ro) ro.observe(el)
    window.addEventListener('resize', measure)
    return () => { if (ro) ro.disconnect(); window.removeEventListener('resize', measure) }
  }, [readingOpen, readerControls, pageMeta])
  const [blobUrl, setBlobUrl] = useState(null)
  // Whether the cropped page could not be built and the raw file is all that is left. The raw file is one half of a
  // printed spread: the Quran column sits off to one side with a wide empty margin, which is the «النص على الشمال»
  // screen. It is a last resort, never a preview.
  const [rawPage, setRawPage] = useState(false)
  const [svgFailed, setSvgFailed] = useState(false)
  const [imgCandidateIdx, setImgCandidateIdx] = useState(0)
  const [showAyahOverlay, setShowAyahOverlay] = useState(false)
  const longPressTimerRef = useRef(null)
  const stopAudioRef = useRef(() => {})
  const [loadingPage, setLoadingPage] = useState(false)
  const [pageRetry, setPageRetry] = useState(0)
  const [searchQ, setSearchQ] = useState('')
  const [jumpInput, setJumpInput] = useState('')
  const [juzPick, setJuzPick] = useState(1)
  const khatmaDay = new Date().toLocaleDateString('en-CA')
  const [khatmahDone, setKhatmahDone] = useState(() => { const v = ls.get('rfq_khatmah_done'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {} })
  const [khatmahRemind, setKhatmahRemind] = useState(() => ls.get('rfq_khatmah_remind') || '')
  const [khatmahNote, setKhatmahNote] = useState('')
  const toggleKhatmahToday = () => { const next = { ...khatmahDone }; const removed = Boolean(next[khatmaDay]); if (removed) delete next[khatmaDay]; else next[khatmaDay] = true; const keys = Object.keys(next).sort().slice(-400); const dropped = Object.keys(next).filter(k => !keys.includes(k)).map(k => ({ date: k })); const trimmed = Object.fromEntries(keys.map(k => [k, true])); setKhatmahDone(trimmed); ls.set('rfq_khatmah_done', trimmed); if (removed) import('../utils/syncDeletion.js').then(m => m.tombstoneNow('khatma', [{ date: khatmaDay }], 'rfq_khatmah_done')).catch(() => {}); if (dropped.length) import('../utils/syncDeletion.js').then(m => m.tombstoneNow('khatma', dropped, 'rfq_khatmah_done')).catch(() => {}) }
  const khatmahStreak = (() => { let n = 0; const d = new Date(); if (!khatmahDone[d.toLocaleDateString('en-CA')]) d.setDate(d.getDate() - 1); while (khatmahDone[d.toLocaleDateString('en-CA')]) { n++; d.setDate(d.getDate() - 1) } return n })()
  const setKhatmahReminder = async time => {
    setKhatmahRemind(time); ls.set('rfq_khatmah_remind', time); setKhatmahNote('')
    if (!time) { await cancelLocalNotification(7001); return }
    const [h, m] = time.split(':').map(Number); const at = new Date(); at.setHours(h, m, 0, 0); if (at <= new Date()) at.setDate(at.getDate() + 1)
    const ok = await scheduleCustomFamilyNotification({ title: wt("وردك اليومي من القرآن"), body: wt("خد دقايق النهاردة لوردك. ربنا يتقبل منك."), atDate: at, idNum: 7001, every: 'day', openTab: 'worship' })
    if (!ok) setKhatmahNote(wt("التذكير بيشتغل على تطبيق الأندرويد بعد ما تسمح بالإشعارات."))
  }
  const [khatmahDays, setKhatmahDays] = useState(() => Number(ls.get('rfq_khatmah_days') || 30))
  const [showTools, setShowTools] = useState(false)
  // The khatma planner is the one card in the prayer pane that is not about today's prayer.
  const [prayerTools, setPrayerTools] = useState(false)

  // Tafsir state (Al-Muyassar / Al-Jalalayn)
  const [tafsirOpen, setTafsirOpen] = useState(false)
  const [tafsirEdition, setTafsirEdition] = useState(() => ls.get('rafeeq_tafsir_ed') || 'ar.muyassar')
  const [tafsirData, setTafsirData] = useState([])
  const [loadingTafsir, setLoadingTafsir] = useState(false)

  const [cachedCount, setCachedCount] = useState(0)
  const [dlState, setDlState] = useState({ busy: false, done: 0, total: 0, failed: 0 })
  const [runAuto, setRunAuto] = useState(() => getMushafRunState().auto)
  // Whether this device can say what kind of connection it is on. When it cannot, the download
  // screen explains itself instead of showing a download that never starts.
  const [linkKnown, setLinkKnown] = useState(() => canTellLinkType())
  // Whether the device says it has a connection at all. The download prompt is a prompt about reading offline, so it
  // only belongs on a screen that is actually offline and missing the page it needs.
  const [online, setOnline] = useState(() => readConnection().online)
  useEffect(() => subscribeConnection(info => { setLinkKnown(info.tells); setOnline(info.online) }), [])

  // Audio playback state: 'page' = Ayah-by-Ayah starting from current page, 'surah' = Full Surah
  const [reciter, setReciter] = useState(() => ls.get('rafeeq_reciter') || RECITERS[0].id)
  const [playMode, setPlayMode] = useState(() => ls.get('rafeeq_quran_play_mode') || 'page')
  const [playingAudio, setPlayingAudio] = useState(false)
  const [audioErr, setAudioErr] = useState('')
  const [activeAyahIdx, setActiveAyahIdx] = useState(0)
  const [autoAdvancePage, setAutoAdvancePage] = useState(false)
  const quranAudioRef = useRef(null)
  // The native service reports the end of a track as mediaAction{action:'ended'}; the listener is registered
  // once on mount, so it reaches the current handler through this ref (same pattern as SurahPlayer's goRef).
  const endedRef = useRef(null)
  // Set when the service reports its queue ran out, so the stop that follows does not cancel the page move.
  const queueEndedRef = useRef(false)
  const playingModeRef = useRef('')
  // One player for the whole app (utils/quranPlayer): the reader and the listening screen mirror its state
  // instead of owning playback, so the same recitation is what the notification's Stop button stops.
  useEffect(() => subscribePlayer(st => setPlayingAudio(!!st.playing && st.source === 'reader')), [])

  const [city, setCity] = useState(prayerCityPreference)
  const [country, setCountry] = useState(prayerCountryPreference)
  const [countryCity, setCountryCity] = useState(prayerCountryCityPreference)
  // 44: the country list ran to every country in the world with no way to look one up.

  // A calculation method the person picked for themselves. Empty means the country's default. It is
  // offered only for methods a published body names for that country, plus the two worldwide ones,
  // so no other country's authority ever appears on this screen.
  const [methodOverride, setMethodOverride] = useState(() => String(ls.get('rafeeq_prayer_method') || ''))
  // Which way the night is divided where the sun never reaches the angle: a setting, not a decision made for
  // the person, because the three published rules print different times for a real prayer.
  const [hlRule, setHlRule] = useState(() => readHighLatitudeRule())
  // Asr by shadow length: Shafi'i (the majority, Egypt's table) unless the person picks Hanafi.
  const [asrSchool, setAsrSchool] = useState(() => readAsrSchool())
  const [methodOpen, setMethodOpen] = useState(false)
  // A saved value is either a governorate key (the original 27) or a town key that hangs under one.
  const cityGov = prayerTownGov(city) || city
  const cityTowns = prayerTownsFor(cityGov)
  const [prayerResume,setPrayerResume]=useState(0)
  const [gpsEnableError,setGpsEnableError]=useState('')
  const [locPerm,setLocPerm]=useState('')
  const [notifPerm,setNotifPerm]=useState('')
  // The offer to move onto the user's own location, shown while the times come from a manual pick and
  // location is not granted. Dismissing it hides the card, not the «حسب موقعي» option in the select above.
  const [gpsPromptOff,setGpsPromptOff]=useState(() => ls.get('rafeeq_prayer_gps_prompt_off') === '1')
  const [prayerError,setPrayerError]=useState(false)
  // The country the phone's own time zone points at, used when nothing was picked and there is no
  // fix. It is shown as the chosen country so the pickers and the times cannot disagree, and it is
  // never written to storage: a real pick or a real fix always wins over it.
  const [zoneCountry,setZoneCountry]=useState('')
  // The city the zone named, when the country ships a city list that carries it. Empty means the
  // country's own row is being used.
  const [zoneCity,setZoneCity]=useState('')
  const [prayers, setPrayers] = useState(() => readCachedPrayerSchedule().snapshot)
  // The coordinates of the place the times on this screen were just computed for. The cached snapshot can be a day
  // old and carry no qibla coordinate, so the freshly computed location wins over it for the card.
  const [qiblaTag, setQiblaTag] = useState('')
  const [prayerCalendar, setPrayerCalendar] = useState(() => readCachedPrayerSchedule().calendar)
  const [prayerMigrationError,setPrayerMigrationError]=useState(false)
  const [prayerClock, setPrayerClock] = useState(() => new Date())
  const prayerDateKey = localDateKey(prayerClock, prayers?.timezone || deviceTimeZone())
  const shownCountry = country || zoneCountry
  const shownCountryCity = country ? countryCity : zoneCity
  // Where the times are computed when the fix is missing, and why: the place that was chosen, the
  // country the phone's time zone points at, or Cairo. The banner names it, so nothing on the screen
  // claims a location the user never gave.
  const fallbackPlace = prayers?.gov || wt("القاهرة")
  const zoneHint = !country && zoneCountry ? wt(" حسب توقيت الموبايل") : ''
  // A fix has a place the device itself named, and the snapshot carries it as gov. The city field shows
  // that name, so the screen never prints a city the person is not in. When the provider could not name
  // the place there is nothing to show, and the field says «حسب موقعي» instead of guessing.
  const deviceCity = prayers?.locationIsGps ? String(prayers?.gov || '').trim() : ''
  const deviceCityLabel = deviceCity && !/حسب موقع|GPS|موقعك/.test(deviceCity) ? deviceCity : ''
  // One source of truth for "which method is this": the provider's own method for the person's place,
  // named when we know it. The Egyptian authority is only right for a manually chosen Egyptian city.
  // Which country the method is being judged against. A pick names it; a fix does not, so the time
  // zone the provider answered with names it instead. Cairo is the app's own fallback and the
  // Egyptian authority is Egypt's, so the zone that means Egypt names EG here even though the place
  // inference deliberately leaves Egypt to the city path.
  const zoneMethodCountry = prayers?.timezone === 'Africa/Cairo' ? 'EG' : inferredPlace(prayers?.timezone || '').code
  const methodCountry = shownCountry || zoneMethodCountry
  const shownMethodId = Number(prayers?.method?.id)
  const methodPublished = Boolean(methodCountry) && isPublishedForCountry(methodCountry, shownMethodId)
  // The line says who computed the times and with which angles, because a method's name is not a
  // source: «حسب طريقة الهيئة» reads as if the authority published these times, and it does not.
  // The default fills the same slot the authority would, and says no published body names the country.
  const methodPhrase = methodPublished ? prayerMethodLabel(prayers?.method) : wt("افتراضية (مفيش طريقة منشورة لبلدك عند AlAdhan)")
  const methodAngles = methodPublished ? (methodScope(shownMethodId)?.angles || '') : ''
  const methodBody = (methodPublished ? wt("محسوبة عبر AlAdhan بزوايا {method}", {method: methodPhrase}) : wt("محسوبة عبر AlAdhan على طريقة {method}", {method: methodPhrase})) + (methodAngles ? ` (${methodAngles})` : '')
  // Where these numbers were worked out. A day computed on the device is the same method with the same
  // angles, but saying the provider answered would name a source the times did not come from.
  const deviceComputed = prayers?.source === 'device'
  const deviceBody = en
    ? wt("محسوبة على جهازك بنفس طريقة AlAdhan، ومش محتاجة نت") + (methodPublished ? ` (${methodPhrase})` : '') + (methodAngles ? ` ${methodAngles}` : '')
    : `محسوبة على جهازك بنفس طريقة AlAdhan${methodPublished ? ` (${methodPhrase})` : ''}${methodAngles ? ` ${methodAngles}` : ''}، ومش محتاجة نت`
  // Egypt's authority publishes its own daily table, so a place in Egypt gets the link to compare
  // against: our numbers are within a minute of it and the difference belongs to the reader.
  const esaTableUrl = methodCountry === 'EG' ? 'https://www.esa.gov.eg/praytimes.aspx' : ''
  // A country with its own published table: the snapshot says so only when those times are the ones
  // on the screen, so the line never claims a table that was not applied.
  const countryTable = countryOverride(prayers?.countryTable)
  const countryTableLine = countryTable ? wt("المواقيت على طريقة {body} ({detail}).", {body: (countryTable.bodyPhrase), detail: (overrideDetail(countryTable))}) : ''
  // The methods the panel may offer: the ones a published body names for this country, then the
  // worldwide ones. A country we cannot name falls back to the worldwide pair alone.
  const methodChoices = methodsForCountry(methodCountry)
  const [loadingPrayers, setLoadingPrayers] = useState(false)
  const [prayerLog, setPrayerLog] = useState(() => { const p = ls.get('rfq_prayer_log'); return p && typeof p === 'object' && !Array.isArray(p) ? p : {} })

  const touchXRef = useRef(null)

  // Adhkar & Tasbeeh state
  // The set that opens is the one due at the person's own Fajr and Maghrib, not a fixed hour.
  const [dhikrCat, setDhikrCat] = useState(() => {
    try {
      const { snapshot } = readCachedPrayerSchedule()
      return adhkarPeriodFor(new Date(), snapshot?.timings, snapshot?.timezone) || ADHKAR_CATS[0]
    } catch { return ADHKAR_CATS[0] }
  })
  // The set that is due at the person's own Fajr and Maghrib, read from the same prayer times the tab
  // opens with. It lifts that chip to the front and marks it; it never reorders anything else.
  const dueAdhkarCat = (() => {
    try { return adhkarPeriodFor(new Date(), prayers?.timings, prayers?.timezone) || null } catch { return null }
  })()
  const [dhikrQ, setDhikrQ] = useState('')
  // Adhkar counters roll over at midnight where the person is, not at Cairo midnight.
  const adhkarDay = () => localDateKey(new Date(), prayers?.timezone)
  const [dhikrCounts, setDhikrCounts] = useState(() => { const s = ls.get('rfq_dhikr_counts'); return s && s.day === adhkarDay() && s.counts ? s.counts : {} })
  const [tasbeeh, setTasbeeh] = useState(() => ls.get('rfq_tasbeeh_count') || 0)
  const [tasbeehTarget, setTasbeehTarget] = useState(() => Number(ls.get('rfq_tasbeeh_target')) || 33)
  useEffect(() => { ls.set('rfq_dhikr_counts', { day: adhkarDay(), counts: dhikrCounts }) }, [dhikrCounts])
  useEffect(() => { ls.set('rfq_tasbeeh_target', tasbeehTarget) }, [tasbeehTarget])

  // Radio state
  const [radioOn, setRadioOn] = useState(false)
  const [radioErr, setRadioErr] = useState('')
  const [radioLoading, setRadioLoading] = useState(false)
  const radioWebPaused = useRef(false)
  const webRadioCtl = useRef({})
  useEffect(() => {
    if (!radioLoading) return
    const radioLoadingTimeout = setTimeout(() => {
      setRadioLoading(false)
      if (!radioOn) setRadioErr(wt("البث أخد وقت طويل في الاتصال. جرّب تبديل السيرفر أو حاول تاني."))
    }, 25000)
    return () => clearTimeout(radioLoadingTimeout)
  }, [radioLoading, radioOn])
  useEffect(() => { if (radioOn) setRadioErr('') }, [radioOn])
  const [radioIdx, setRadioIdx] = useState(0)
  const radioRef = useRef(null)
  const radioDropTimer = useRef(null)
  // The web player's servers it has already tried since the last deliberate start. A live stream that drops
  // walks this list before the radio stops; a fresh start clears it.
  const radioWebTried = useRef([])
  // Each start gets a token; pressing stop while connecting bumps it so the old start gives up.
  const radioToken = useRef(0)
  const radioDetailRef = useRef('')
  useEffect(() => {
    // Only the WebView element is silenced here. A recitation starting now takes the same service over, so the
    // stream is replaced inside it and the one notification is updated in place instead of blinking.
    const stopRadio = () => { radioRef.current?.pause(); radioWebPaused.current = false; setRadioOn(false) }
    window.addEventListener('rfq_stop_radio', stopRadio)
    return () => { window.removeEventListener('rfq_stop_radio', stopRadio); clearTimeout(radioDropTimer.current) }
  }, [])

  useEffect(() => { countCachedMushafPages().then(setCachedCount) }, [dlState.busy])

  const readerDialog = useModal(readingOpen, () => { setReadingOpen(false); stopAudioRef.current?.() })
  const tafsirDialog = useModal(tafsirOpen, () => setTafsirOpen(false))

  const ensurePageMeta = async (pNum, signal) => {
    const cacheKey = `rafeeq_mushaf_p_v2_${pNum}`
    const cachedMeta = ls.get(cacheKey)
    if (cachedMeta && Array.isArray(cachedMeta.ayahs) && cachedMeta.ayahs.length && cachedMeta.ayahs[0]?.sura) {
      return cachedMeta
    }
    const r = await fetch(`${WORSHIP_META.quranApi}/page/${pNum}/${WORSHIP_META.quranEdition}`, { signal })
    const j = await r.json()
    if (j?.code === 200 && j?.data?.ayahs?.length) {
      const ayahs = j.data.ayahs, first = ayahs[0]
      const clean = {
        page: pNum,
        juz: first?.juz || juzForPage(pNum),
        surahNum: first?.surah?.number || surahForPage(pNum),
        surahName: first?.surah?.name || '',
        ayahs: ayahs.map(a => ({
          n: a.numberInSurah,
          sura: a.surah?.number || surahForPage(pNum),
          surah: a.surah?.name || '',
          globalNum: a.number || 1,
          t: a.text
        }))
      }
      ls.set(cacheKey, clean)
      return clean
    }
    return null
  }

  useEffect(() => {
    const pNum = Math.min(604, Math.max(1, Number(page) || 1))
    if (readerScrollRef.current) readerScrollRef.current.scrollTop = 0
    ls.set('rafeeq_last_mushaf_page', pNum)
    setLastPage(pNum)
    setActiveAyahIdx(0)

    const ctrl = new AbortController()
    let activeUrl = null

    if (readingOpen) {
      setSvgFailed(false)
      setRawPage(false)
      setTopSurah(0)
      setLoadingPage(true)

      fetchAndCacheMushafPage(pNum, ctrl.signal)
        .then(res => {
          if (ctrl.signal.aborted) return
          activeUrl = res.blobUrl
          setBlobUrl(res.blobUrl)
          setSvgFailed(false)
          if (res.topSurah) setTopSurah(res.topSurah)
          else fetch(res.blobUrl).then(r => r.text()).then(t => { const n = firstSurahInSvg(t); if (n && !ctrl.signal.aborted) setTopSurah(n) }).catch(() => {})
          // warm the next page so swiping feels instant
          if (pNum < 604) fetchAndCacheMushafPage(pNum + 1).then(r => r?.blobUrl && URL.revokeObjectURL(r.blobUrl)).catch(() => {})
        })
        .catch(() => {
          if (!ctrl.signal.aborted) {
            // The cropped page could not be built, so the raw file is the only page left: shown now, and only now.
            setBlobUrl(null)
            setRawPage(true)
            setSvgFailed(false)
          }
        })
        .finally(() => { if (!ctrl.signal.aborted) setLoadingPage(false) })
    }

    if (readingOpen) markWirdRead({ page: pNum, surahNum: lastSurah?.num, surahName: lastSurah?.name })
    ensurePageMeta(pNum, ctrl.signal)
      .then(clean => {
        if (!clean || ctrl.signal.aborted) return
        setPageMeta(clean)
        if (readingOpen && clean.surahNum) markWirdRead({ page: pNum, surahNum: clean.surahNum, surahName: clean.surahName })
        if (clean.surahNum) {
          const sObj = { num: clean.surahNum, name: clean.surahName }
          setLastSurah(sObj)
          ls.set('rafeeq_last_mushaf_surah', sObj)
        }
      })
      .catch(() => {})

    return () => {
      ctrl.abort()
      if (activeUrl) URL.revokeObjectURL(activeUrl)
    }
  }, [page, readingOpen, pageRetry])

  // Load Tafsir for current page when Tafsir drawer is open
  useEffect(() => {
    if (!tafsirOpen) return
    const pNum = Math.min(604, Math.max(1, Number(page) || 1))
    const tKey = `rafeeq_tafsir_${tafsirEdition}_p_${pNum}`
    const cachedTafsir = ls.get(tKey)
    if (Array.isArray(cachedTafsir) && cachedTafsir.length) {
      setTafsirData(cachedTafsir)
      return
    }
    const ctrl = new AbortController()
    setLoadingTafsir(true)
    Promise.all([
      ensurePageMeta(pNum, ctrl.signal),
      fetch(`${WORSHIP_META.quranApi}/page/${pNum}/${tafsirEdition}`, { signal: ctrl.signal }).then(r => r.json())
    ])
      .then(([meta, tj]) => {
        if (ctrl.signal.aborted) return
        if (tj?.code === 200 && Array.isArray(tj?.data?.ayahs)) {
          const merged = tj.data.ayahs.map((ta, idx) => ({
            n: ta.numberInSurah,
            sura: ta.surah?.number || meta?.ayahs?.[idx]?.sura || surahForPage(pNum),
            surahName: ta.surah?.name || meta?.ayahs?.[idx]?.surah || '',
            uthmani: meta?.ayahs?.[idx]?.t || '',
            tafsir: ta.text || ''
          }))
          ls.set(tKey, merged)
          setTafsirData(merged)
        }
      })
      .catch(() => {})
      .finally(() => { if (!ctrl.signal.aborted) setLoadingTafsir(false) })
    return () => ctrl.abort()
  }, [tafsirOpen, page, tafsirEdition])

  // Native playback goes through RafeeqAudioService (the same foreground service the radio uses), so a
  // recitation keeps playing with the screen off. The WebView <audio> element stays as the web fallback.

  // The rest of the page as one queue, and the pages after it are added to it while the app is still in the
  // foreground, so a locked screen keeps reciting past the end of the page instead of stopping there. The page
  // keeps a parallel map of where every queue entry came from, so it can show the right page and ayah for an
  // entry the service started on its own.
  const readerQueueMapRef = useRef([])
  const readerBasePageRef = useRef(0)
  const readerTopPageRef = useRef(0)
  const ayahQueueFrom = (startIdx, map) => {
    const list = pageMeta?.page === page && Array.isArray(pageMeta?.ayahs) ? pageMeta.ayahs : []
    if (!list.length) return []
    const start = Math.max(0, Math.min(list.length - 1, startIdx))
    return list.slice(start).map((a, i) => {
      const urls = buildEveryAyahUrls(reciter, a.sura || surahForPage(page), a.n || 1)
      if (map) map.push({ page, idx: start + i })
      // The entry carries where it came from, so the service can hand it back after the app is reopened.
      return { url: urls[0], title: wt("{surah} — آية {n}", {surah: (a.surah || curSurahName), n: (a.n)}), alternatives: urls.slice(1), meta: JSON.stringify({ page, idx: start + i }) }
    })
  }
  const pageQueueItems = (pNum, meta) => {
    const items = []
    const entries = []
    ;(meta?.ayahs || []).forEach((a, i) => {
      const urls = buildEveryAyahUrls(reciter, a.sura || surahForPage(pNum), a.n || 1)
      items.push({ url: urls[0], title: wt("{surah} — آية {n}", {surah: (a.surah || curSurahName), n: (a.n)}), alternatives: urls.slice(1), meta: JSON.stringify({ page: pNum, idx: i }) })
      entries.push({ page: pNum, idx: i })
    })
    return { items, entries }
  }
  // Three pages ahead of the recitation. Each one is fetched and cached now, while the app is in the foreground,
  // so nothing has to be fetched at the moment the screen goes off.
  const topUpReaderQueue = async () => {
    if (!readerQueueMapRef.current.length) return
    while (readerTopPageRef.current < 604 && readerTopPageRef.current < readerBasePageRef.current + 3) {
      const nextPage = readerTopPageRef.current + 1
      const meta = await ensurePageMeta(nextPage).catch(() => null)
      if (!meta?.ayahs?.length) return
      readerTopPageRef.current = nextPage
      const { items, entries } = pageQueueItems(nextPage, meta)
      readerQueueMapRef.current.push(...entries)
      appendRecitationQueue(items)
    }
  }
  const playSpecificAyah = async (ayahObj, idx = 0, mode = 'page') => {
    if (!ayahObj) return false
    const urls = buildEveryAyahUrls(reciter, ayahObj.sura || surahForPage(page), ayahObj.n || 1)
    setActiveAyahIdx(idx)
    setAudioErr('')
    const map = []
    const queue = mode === 'page' ? ayahQueueFrom(idx, map) : []
    readerQueueMapRef.current = map
    readerBasePageRef.current = page
    readerTopPageRef.current = page
    const ok = await playRecitation({
      url: urls[0],
      alternatives: urls.slice(1),
      title: wt("{surah} — آية {n}", {surah: (ayahObj.surah || curSurahName), n: (ayahObj.n)}),
      artist: RECITERS.find(r => r.id === reciter)?.name || wt("رفيق"),
      source: 'reader',
      meta: { page, ayah: ayahObj.n, surah: ayahObj.sura, surahName: ayahObj.surah || curSurahName, reciter },
      queue,
      onEnded: () => endedRef.current?.(),
      onTrack: ({ index }) => {
        if (mode !== 'page' || index < 0) return
        const entry = readerQueueMapRef.current[index]
        if (entry) { setPage(entry.page); setActiveAyahIdx(entry.idx) }
        topUpReaderQueue().catch(() => {})
      }
    })
    if (!ok) {
      readerQueueMapRef.current = []
      setAudioErr(wt("مقدرتش أشغّل التلاوة. اتأكد من اتصالك بالنت وحاول تاني."))
      return false
    }
    playingModeRef.current = mode
    saveAudioResume({ page, ayah: ayahObj.n, surah: ayahObj.sura, surahName: ayahObj.surah || curSurahName, mode: 'page', reciter })
    topUpReaderQueue().catch(() => {})
    return true
  }

  // Auto-start first ayah when autoAdvancePage flips to the next page
  useEffect(() => {
    if (!autoAdvancePage || !playingAudio) return
    if (pageMeta?.page === page && pageMeta?.ayahs?.length) {
      setAutoAdvancePage(false)
      playSpecificAyah(pageMeta.ayahs[0], 0)
    }
  }, [pageMeta, page, autoAdvancePage, playingAudio])

  const openPageFullScreen = pNum => {
    const n = Math.max(1, Math.min(604, Number(pNum) || 1))
    setTopSurah(0)
    setSvgFailed(false)
    setPage(n)
    setReadingOpen(true)
    setReaderControls(true)
  }

  const toggleBookmark = pNum => {
    const exists = bookmarks.includes(pNum)
    const next = exists ? bookmarks.filter(x => x !== pNum) : [...bookmarks, pNum].sort((a, b) => a - b)
    setBookmarks(next)
    ls.set('rafeeq_mushaf_bookmarks', next)
  }

  const startDownload = async (from, to) => {
    if (dlState.busy) return
    // Asking for the whole mushaf also lifts a stop, so the automatic download may resume.
    if (from === 1 && to === 604) allowMushafAutoDownload()
    await startMushafRun({ from, to })
  }

  // One run feeds both bars: the strip at the top of the app and this screen's own bar.
  useEffect(() => subscribeMushafRun(s => {
    setDlState({ busy: s.busy, done: s.done, total: s.total, failed: s.failed })
    setRunAuto(s.auto)
    if (!s.busy && s.cached) setCachedCount(s.cached)
  }), [])

  // The service keeps playing after the page is gone. Reading its state on mount is what stops the app from
  // showing a recitation as stopped and starting a fresh queue over the one that never stopped, and the queue it
  // hands back is what puts the reader on the ayah being recited instead of leaving the mushaf standing still.
  useEffect(() => {
    let cancelled = false
    syncWithService().then(st => {
      if (cancelled || !st || st.source !== 'reader') return
      // The mapping lives in readerQueueRestore, so it is a function a test can call: a surah queue, a broken meta
      // or another screen's recitation all come back as null and the reader is left alone.
      const restore = readerRestoreFromService(st)
      if (!restore) return
      readerQueueMapRef.current = restore.map
      readerBasePageRef.current = restore.basePage
      readerTopPageRef.current = restore.topPage
      setPage(restore.at.page)
      setActiveAyahIdx(restore.at.idx)
      playingModeRef.current = 'page'
      // A paused recitation is where the person left it, not something playing: showing it as playing is what put
      // «إيقاف التلاوة» and the floating stop button on a mushaf that was silent.
      setPlayingAudio(restore.playing)
      setRecitationHandlers({
        onEnded: () => endedRef.current?.(),
        onTrack: ({ index }) => {
          const entry = readerQueueMapRef.current[index]
          if (entry) { setPage(entry.page); setActiveAyahIdx(entry.idx) }
          topUpReaderQueue().catch(() => {})
        }
      })
    }).catch(() => {})
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    const mn = typeof window !== 'undefined' ? window.Capacitor?.Plugins?.MediaNotif : null
    if (!mn?.addListener) return
    let active = true
    const listeners = []
    const listen = (event, fn) => Promise.resolve(mn.addListener(event, fn)).then(handle => {
      if (active) listeners.push(handle)
      else handle?.remove?.()
    })
    const reflectRadioState = ({ state, detail } = {}) => {
      if (!active) return
      setRadioLoading(state === 'loading')
      setRadioOn(state === 'playing')
      // One service, one thing playing: a radio that is starting or playing means the recitation it replaced is
      // over, so the reader and the listening screen must not keep showing it as playing.
      if (state === 'playing' || state === 'loading') {
        playingModeRef.current = null
        setPlayingAudio(false)
        setAutoAdvancePage(false)
        readerQueueMapRef.current = []
      }
      if (state === 'failed') {
        if (detail) radioDetailRef.current = detail
        const a = radioRef.current
        if (a && radioUrlsRef.current?.urls?.length) {
          a.src = radioUrlsRef.current.urls[0]
          a.play().then(() => { if (active) { setRadioOn(true); setRadioLoading(false); setRadioErr('') } })
            .catch(() => { if (active) setRadioErr(wt("البث وقف أو تعذر تشغيله. اتأكد من الاتصال وحاول تاني.")) })
        } else {
          setRadioErr(wt("البث وقف أو تعذر تشغيله. اتأكد من الاتصال وحاول تاني."))
        }
      }
    }
    listen('mediaAction', ev => {
      if (ev?.action === 'ended') { queueEndedRef.current = true; endedRef.current?.(); return }
      if (ev?.action === 'toggle' && radioRef.current?.getAttribute('src') && !quranAudioRef.current?.getAttribute('src')) {
        if (!webRadioCtl.current.pause?.()) webRadioCtl.current.resume?.()
        return
      }
      if (ev?.action === 'pause' && radioRef.current?.getAttribute('src') && !quranAudioRef.current?.getAttribute('src')) {
        webRadioCtl.current.pause?.()
        return
      }
      // The service is the source of truth for what is audible, whichever screen started it.
      if (ev?.action === 'playing') { setPlayingAudio(true); return }
      if (ev?.action === 'paused' || ev?.action === 'stopped') {
        // The queue ran out on its own: the page is already moving to the next one, and this stop must not
        // cancel that move. Any other stop clears everything.
        if (queueEndedRef.current) { queueEndedRef.current = false; return }
        playingModeRef.current = null
        setPlayingAudio(false)
        setAutoAdvancePage(false)
        return
      }
      if (ev?.action === 'stopQuran') { stopAudioRef.current?.(); return }
      if (ev?.action === 'stop' || ev?.action === 'toggle' || ev?.action === 'pause') {
        radioWebPaused.current = false
        radioRef.current?.pause()
        quranAudioRef.current?.pause()
        // The sound comes from the foreground service, not from the WebView element: the service has to be told.
        if (playingModeRef.current) { try { Promise.resolve(mn.stopNative?.()).catch(()=>{}) } catch {} }
        playingModeRef.current = null
        setPlayingAudio(false)
        setAutoAdvancePage(false)
        setRadioOn(false)
      }
    }).catch(()=>{})
    if (mn.getRadioState) listen('radioState', reflectRadioState)
      .then(()=>mn.getRadioState()).then(reflectRadioState).catch(()=>{})
    return () => {
      active = false
      listeners.forEach(handle => handle?.remove?.())
    }
  }, [])

  const toggleSurahAudio = async () => {
    if (playingAudio) {
      stopRecitation()
      readerQueueMapRef.current = []
      setAutoAdvancePage(false)
      return
    }
    setAudioErr('')

    if (playMode === 'page') {
      let meta = pageMeta?.page === page ? pageMeta : null
      if (!meta?.ayahs?.length) {
        meta = await ensurePageMeta(page).catch(() => null)
        if (meta) setPageMeta(meta)
      }
      if (meta?.ayahs?.length) {
        const idx = Math.min(activeAyahIdx, meta.ayahs.length - 1)
        const ok = await playSpecificAyah(meta.ayahs[idx], idx)
        if (ok) return
      }
    }

    // Fallback or explicit 'surah' mode: play the Surah of the current page
    const sNum = topSurah || (pageMeta?.page === page ? pageMeta?.surahNum : 0) || surahForPage(page) || 1
    const [surahUrl, ...surahAlts] = surahAudioUrls(reciter, sNum)
    if (!surahUrl) {
      setAudioErr(wt("هذا القارئ متاح آية آية فقط. اختر قارئاً آخر لتلاوة السورة كاملة."))
      return
    }
    readerQueueMapRef.current = []
    const ok = await playRecitation({
      url: surahUrl,
      alternatives: surahAlts,
      title: curSurahName || wt("تلاوة القرآن الكريم"),
      artist: RECITERS.find(r => r.id === reciter)?.name || wt("رفيق"),
      source: 'reader',
      meta: { page, surah: sNum, surahName: curSurahName, reciter },
      queue: surahQueue(sNum, reciter),
      onEnded: () => endedRef.current?.(),
      // Listening to a whole surah takes the mushaf with it, surah by surah, so the page always shows what is
      // being recited, including one the service started while the screen was off.
      onTrack: ({ index }) => {
        if (index <= 0) return
        const n = ((sNum - 1 + index) % 114) + 1
        const p = SURAH_START_PAGES[n - 1]
        if (p) setPage(p)
      }
    })
    if (!ok) {
      // The whole-surah file is gone on every host. The same reciter's ayah set is a second source, so the surah
      // carries on ayah by ayah from its first ayah, and the line under the page says the source switched.
      const byAyahs = await playSurahByAyahs({
        surahNum: sNum,
        reciterId: reciter,
        artist: RECITERS.find(r => r.id === reciter)?.name || wt("رفيق"),
        source: 'reader',
        onEnded: () => endedRef.current?.()
      })
      if (!byAyahs) { setAudioErr(wt("مقدرتش أشغّل التلاوة. اتأكد من اتصالك بالنت وحاول تاني.")); return }
      setAudioErr(wt("مصدر السورة كاملة ما استجابش، فبنكملها آية آية بنفس القارئ."))
    }
    playingModeRef.current = 'surah'
    saveAudioResume({ page, surah: sNum, surahName: curSurahName, mode: 'surah', reciter })
  }

  // The one stop path for the recitation: in-app control, the shade, leaving the reader, backgrounding.
  const stopQuranAudio = () => {
    stopRecitation()
    readerQueueMapRef.current = []
    playingModeRef.current = null
    setPlayingAudio(false)
    setAutoAdvancePage(false)
    syncMediaPlaybackNotif(false)
  }
  stopAudioRef.current = stopQuranAudio

  const handleAudioEnded = () => {
    if (playingModeRef.current === 'page' && pageMeta?.page === page && pageMeta?.ayahs?.length) {
      const nextIdx = activeAyahIdx + 1
      if (nextIdx < pageMeta.ayahs.length) {
        playSpecificAyah(pageMeta.ayahs[nextIdx], nextIdx)
        return
      }
      if (page < 604) {
        setAutoAdvancePage(true)
        setPage(p => Math.min(604, p + 1))
        return
      }
    }
    setPlayingAudio(false)
    syncMediaPlaybackNotif(false)
  }

  // Kept current on every render so the mount-time mediaAction listener always calls the latest one.
  endedRef.current = handleAudioEnded

  // A recitation is not stopped when the app leaves the foreground. It used to be, and that one listener was
  // why locking the screen ended the recitation and took the notification down with it. The service owns
  // playback now: it keeps reciting with the screen off, and the app, the notification and the lock screen
  // are the only things that stop it.

  // The published prayer table is part of this screen's key: a correction lands on the open screen.
  const prayerTable = usePrayerTableVersion()
  useEffect(() => {
    if (sub !== 'prayers') return
    const updateClock = () => setPrayerClock(new Date())
    updateClock()
    const timer = setInterval(updateClock, 30000)
    const resume=()=>{if(!document.hidden){updateClock();setPrayerResume(n=>n+1)}}
    document.addEventListener('visibilitychange', resume)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [sub])

  useEffect(() => {
    if (sub !== 'prayers') return
    let cancelled = false
    setLoadingPrayers(true)
    setPrayerError(false)
    const apply = ({snapshot,calendar}) => {setPrayers(snapshot);setPrayerCalendar(calendar)}
    getCoordsIfAllowed().then(async pos => {
      const cleared=await clearObsoleteGpsPrayerNotifications()
      if(cancelled)return
      setPrayerMigrationError(!cleared)
      if(!cleared)throw Error('Old prayer notification cancellation failed')
      if(readCachedPrayerSchedule().rejectedLegacyGps)await syncAllWidgets()
      if(cancelled)return
      // «مصر» in the country list means the governorate and town picker, not the country point.
      // No fix and nothing picked: the country the phone's own time zone points at, so the times are
      // the user's country instead of Cairo. A pick or a fix always wins over this.
      const inferred = !country && !city && !pos?.ok ? inferredPlace() : { code: '', city: '' }
      const place = country || inferred.code
      const placeCity = country ? (country !== 'EG' ? countryCity : '') : inferred.city
      const location=prayerLocation(city,pos,place==='EG'?'':place,placeCity,methodOverride,asrSchool)
      // A fix has a country too, and the picker should name it instead of «حسب موقعي». This is the label
      // only: the times still come from the coordinates, and the provider picks the country's own method
      // from them. The hint beside it already says the country came from the phone's time zone.
      const zoneLabel = !country && !city && pos?.ok ? inferredPlace().code : inferred.code
      if (!cancelled) { setZoneCountry(zoneLabel); setZoneCity(inferred.city) }
      if(!cancelled)setQiblaTag(location.qiblaCoordTag||'')
      const cache=readPrayerSchedule(location)
      apply(cache)
      const next=await loadPrayerSchedule(location)
      if(cancelled)return
      savePrayerSchedule(next)
      apply(next)
      if(next.refreshed){
        scheduleWorshipNotifications(next.snapshot.timings,next.calendar,next.snapshot).catch(()=>{})
        syncAllWidgets().catch(()=>{})
      }
    }).catch(()=>{if(!cancelled)setPrayerError(true)}).finally(()=>{if(!cancelled)setLoadingPrayers(false)})
    return ()=>{cancelled=true}
  }, [sub, city, country, prayerDateKey, prayerResume, methodOverride, hlRule, asrSchool, prayerTable])

  // Deny-state awareness for the prayers screen: re-read both permission states on open and on
  // returning from Android settings, so the grant cards below flip themselves without a reload.
  useEffect(() => {
    if (sub !== 'prayers') return
    let live = true
    const read = () => {
      getLocationPermissionState().then(s => { if (live) setLocPerm(s) }).catch(() => {})
      getNotificationPermissionState().then(s => { if (live) setNotifPerm(s) }).catch(() => {})
    }
    read()
    const onVis = () => { if (document.visibilityState !== 'hidden') read() }
    window.addEventListener('focus', onVis)
    document.addEventListener('visibilitychange', onVis)
    return () => { live = false; window.removeEventListener('focus', onVis); document.removeEventListener('visibilitychange', onVis) }
  }, [sub, prayerResume])

  // The error line promises the times load by themselves once there is a connection, so the screen
  // refetches on reconnect rather than waiting for the retry tap.
  useEffect(() => onReconnect(() => setPrayerResume(n => n + 1)), [])

  // Explicit tap: allowed to prompt for the location permission, unlike the silent background read.
  const useMyLocation = async () => {
    setGpsEnableError('')
    const res = await getCurrentCoords()
    if (res?.ok) setPrayerResume(n => n + 1)
    else setGpsEnableError(res?.error || wt("تعذر تحديد موقعك حالياً."))
  }
  // Denied on Android: the system dialog never comes back, so the only path is the app's settings page.
  const grantLocation = async () => {
    if (isNativeApp() && locPerm === 'denied') { await openAppSettings(); return }
    useMyLocation()
  }
  // Manual pick -> «حسب موقعي»: clear the country/city choice first, then ask for the permission the way the
  // denied card does (settings on Android after a hard denial, the system prompt otherwise).
  const switchToGps = () => {
    ls.set('rafeeq_prayer_country', '')
    ls.set('rafeeq_prayer_city_mode', 'auto')
    ls.set('rafeeq_prayer_city', '')
    ls.set('rafeeq_prayer_country_city', '')
    setCountry('')
    setCountryCity('')
    setCity('')
    grantLocation()
  }
  const dismissGpsPrompt = () => { ls.set('rafeeq_prayer_gps_prompt_off', '1'); setGpsPromptOff(true) }
  const grantNotifications = async () => {
    if (isNativeApp() && notifPerm === 'denied') { await openNotificationSettings(); return }
    const r = await requestAllNotificationPermissions().catch(() => null)
    if (r?.ok) {
      setNotifPerm('granted')
      // same Android permission covers server pushes: link this device right away
      if (isNativeApp()) registerNativePushToken(false).catch(() => {})
      return
    }
    // failed without a hard denial: re-read the real state; the card stays unless the system says granted
    const np = await getNotificationPermissionState().catch(() => 'denied')
    setNotifPerm(np === 'granted' ? 'granted' : 'denied')
  }

  const radioUrlsRef = useRef(null)
  const radioOverride = remoteCfg?.radioStreamOverride
  const radioExtraRef = useRef({ override: undefined, url: '', started: false })
  const loadRadioUrls = async () => {
    const list = [radioOverride, WORSHIP_META.radioStream, ...WORSHIP_META.radioFallbacks]
      .filter(url => /^https:\/\//i.test(url || ''))
    const extra = radioExtraRef.current
    if (!extra.started || extra.override !== radioOverride) {
      // Station lookup runs in the background so the first tap never waits on it.
      radioExtraRef.current = { override: radioOverride, url: '', started: true }
      const ctrl = new AbortController()
      const timeout = setTimeout(() => ctrl.abort(), 4000)
      fetch(WORSHIP_META.radioApi, { signal: ctrl.signal }).then(r => r.ok ? r.json() : null).then(data => {
        const station = (data?.radios || []).find(radio =>
          /إذاعة القرآن الكريم.*القاهرة/.test(radio?.name || '') && /^https:\/\//i.test(radio?.url || ''))
        if (station) radioExtraRef.current.url = station.url
      }).catch(() => {}).finally(() => clearTimeout(timeout))
    }
    if (radioExtraRef.current.url) list.push(radioExtraRef.current.url)
    const urls = [...new Set(list)]
    radioUrlsRef.current = { override: radioOverride, urls }
    return urls
  }

  // Web-audio radio: a real pause keeps the notification (it switches to a Play button); only the close button dismisses it.
  const pauseWebRadio = () => {
    const a = radioRef.current
    if (!a || !a.getAttribute('src') || a.paused) return false
    a.pause()
    radioWebPaused.current = true
    setRadioOn(false)
    syncMediaPlaybackNotif(false, '', '', '', [], false, true)
    return true
  }
  const resumeWebRadio = async () => {
    const a = radioRef.current
    if (!radioWebPaused.current || !a || !a.getAttribute('src')) return false
    try {
      await a.play()
      radioWebPaused.current = false
      setRadioOn(true)
      syncMediaPlaybackNotif(true)
      return true
    } catch {
      radioWebPaused.current = false
      try { a.removeAttribute('src'); a.load() } catch {}
      return false
    }
  }
  // A live stream that drops mid-recitation is not the end of the radio. The app already carries the station's
  // alternates (override, the bundled stream, its fallbacks and the one the station API answers with) and the
  // Android service walks them before it gives up; the web player stopped on the first error and told the person
  // to go and find another server himself. It walks the same list now, says it is switching, and only stops when
  // every server has been tried. rfq_stop_radio is untouched: that one is a deliberate stop, not a failure.
  const webRadioNextServer = async () => {
    const a = radioRef.current
    if (!a) return false
    const urls = [...new Set([apiUrl('/api/ip?radio=1'), ...(radioUrlsRef.current?.urls || [])])]
    const tried = radioWebTried.current
    for (;;) {
      const current = a.getAttribute('src') || ''
      if (current && !tried.includes(current)) tried.push(current)
      const next = urls.find(u => !tried.includes(u))
      if (!next) return false
      tried.push(next)
      setRadioErr(en ? 'Trying another server…' : wt("بجرب سيرفر تاني…"))
      try {
        a.src = next
        await a.play()
        setRadioOn(true)
        setRadioErr('')
        syncMediaPlaybackNotif(true, wt("إذاعة القرآن الكريم — القاهرة"), wt("بث مباشر · تطبيق رفيق"))
        return true
      } catch {}
    }
  }
  // A stream can end without an error: a server that closes the connection cleanly fires `ended`, and a silent
  // stall fires `stalled`. With the handler on `error` alone the audio stopped and the button stayed green, with no
  // server tried and no sentence said. All three events go through the same walk. A stall waits a few seconds first,
  // because a stream that recovers on its own must not lose the server it was on.
  const radioDropped = () => {
    if (radioLoading || !radioOn) return
    webRadioNextServer().then(moved => {
      if (moved) return
      setRadioOn(false)
      syncMediaPlaybackNotif(false)
      setRadioErr(en ? 'The stream stopped. Try another server.' : wt("توقف البث. جرّب سيرفر تاني."))
    })
  }
  const radioStalled = () => {
    clearTimeout(radioDropTimer.current)
    radioDropTimer.current = setTimeout(radioDropped, 5000)
  }
  const radioRecovered = () => { clearTimeout(radioDropTimer.current); radioDropTimer.current = null }

  webRadioCtl.current = { pause: pauseWebRadio, resume: resumeWebRadio }

  const toggleRadio = async (forceIdx = null) => {
    const a = radioRef.current
    if (radioLoading && forceIdx === null) {
      radioToken.current++
      setRadioLoading(false)
      setRadioOn(false)
      if (a) { try { a.pause(); a.removeAttribute('src'); a.load() } catch {} }
      syncMediaPlaybackNotif(false)
      return
    }
    if (radioLoading) return
    const token = ++radioToken.current
    const stale = () => token !== radioToken.current
    const cap = typeof window !== 'undefined' ? window.Capacitor : null
    const isAndroidNative = !!(cap?.isNativePlatform?.() && cap?.Plugins?.MediaNotif?.playUrl)
    setRadioErr('')
    haptic(10)
    if (radioOn && forceIdx === null) {
      // Web-audio fallback playing: pause that first (the native service is not running in this case).
      if (pauseWebRadio()) return
      // Android: a real pause keeps the notification with Play/Pause; playing again restarts the live stream.
      if (isAndroidNative && cap.Plugins.MediaNotif.pauseNative) {
        try { await cap.Plugins.MediaNotif.pauseNative(); setRadioOn(false); return } catch {}
      }
      if (a) { try { a.pause(); a.removeAttribute('src'); a.load() } catch {} }
      setRadioOn(false)
      syncMediaPlaybackNotif(false)
      return
    }
    if (forceIdx === null && radioWebPaused.current && await resumeWebRadio()) return
    radioWebPaused.current = false
    if (forceIdx !== null && a) { try { a.pause(); a.removeAttribute('src'); a.load() } catch {} }
    setRadioLoading(true)
    const rawUrls = await loadRadioUrls()
    if (stale()) return
    const idx = (forceIdx !== null ? forceIdx : radioIdx) % Math.max(1, rawUrls.length)
    const urls = [...rawUrls.slice(idx), ...rawUrls.slice(0, idx)]
    if (isAndroidNative && urls[0]) {
      try {
        await syncMediaPlaybackNotif(true, wt("إذاعة القرآن الكريم — القاهرة"), wt("بث مباشر · تطبيق رفيق"), urls[0], urls.slice(1), true)
        if (stale()) { syncMediaPlaybackNotif(false); return }
        if (!cap.Plugins.MediaNotif.getRadioState) { setRadioOn(true); setRadioLoading(false); return }
        const okNative = await new Promise(resolve => {
          let done = false
          const finish = val => { if (!done) { done = true; resolve(val) } }
          const t = setTimeout(() => finish(false), 15000)
          const startedAt = Date.now()
          let sawActive = false
          const poll = setInterval(() => {
            cap.Plugins.MediaNotif.getRadioState().then(r => {
              if (r?.state === 'loading' || r?.state === 'playing') sawActive = true
              if (r?.state === 'playing') { clearTimeout(t); clearInterval(poll); finish(true) }
              // A "failed" read before the service reported loading is the previous attempt's leftover, not this one.
              else if (r?.state === 'failed' && (sawActive || Date.now() - startedAt > 3000)) { clearTimeout(t); clearInterval(poll); radioDetailRef.current = r?.detail || ''; finish(false) }
              // The service reports "loading" while it works, so a slow start keeps waiting up to 15 s; any other state after 9 s means it never started.
              else if (Date.now() - startedAt > 9000 && r?.state !== 'loading') { clearTimeout(t); clearInterval(poll); finish(false) }
            }).catch(() => {})
          }, 250)
          setTimeout(() => clearInterval(poll), 15200)
        })
        if (stale()) { syncMediaPlaybackNotif(false); return }
        if (okNative) { setRadioOn(true); setRadioLoading(false); return }
        syncMediaPlaybackNotif(false)
      } catch {}
    }
    if (!a) { setRadioLoading(false); return }
    // The station redirects to plain http, which a https page blocks; the app's own
    // endpoint hands back the same stream over https, so try it first.
    const webUrls = [apiUrl('/api/ip?radio=1'), ...urls]
    radioWebTried.current = []
    for (const u of webUrls) {
      let timeout
      try {
        if (stale()) return
        a.src = u
        await Promise.race([a.play(), new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('timeout')), 4500) })])
        if (stale()) { a.pause(); a.removeAttribute('src'); a.load(); return }
        setRadioOn(true)
        setRadioLoading(false)
        radioWebPaused.current = false
        syncMediaPlaybackNotif(true, wt("إذاعة القرآن الكريم — القاهرة"), wt("بث مباشر · تطبيق رفيق"))
        if ('mediaSession' in navigator) {
          try {
            navigator.mediaSession.metadata = new MediaMetadata({
              title: en ? 'Cairo Quran Radio (Live)' : wt("إذاعة القرآن الكريم — القاهرة"),
              artist: wt("بث مباشر · تطبيق رفيق"),
              artwork: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }]
            })
            // The radio's play is not offered to the media session: a car or a headset asking for play is the phone
            // starting a live stream in someone's pocket. Pause and stop stay, because they only take sound away.
            navigator.mediaSession.setActionHandler('pause', () => { webRadioCtl.current.pause?.() })
            navigator.mediaSession.setActionHandler('stop', () => { radioRef.current?.pause(); setRadioOn(false); syncMediaPlaybackNotif(false) })
          } catch {}
        }
        return
      } catch {
        a.pause()
        a.removeAttribute('src')
        a.load()
      } finally {
        clearTimeout(timeout)
      }
    }
    if (stale()) return
    setRadioLoading(false)
    setRadioOn(false)
    syncMediaPlaybackNotif(false)
    setRadioErr(wt("تعذر تشغيل البث حالياً — تأكد من الاتصال بالإنترنت وجرّب بعد شوية.") + (radioDetailRef.current ? ' (' + radioDetailRef.current + ')' : ''))
  }

  const now = new Date()
  const cal = getMonthPrayerCalendar(prayerLog, now.getFullYear(), now.getMonth())
  const todayKey = prayerDateKey
  const todayPrayers = prayerLog[todayKey] || {}
  const togglePrayerDone = k => { haptic(10); setPrayerLog(prev => {
    const day = { ...(prev[todayKey] || {}) }
    day[k] = !day[k]
    const next = { ...prev, [todayKey]: day }
    ls.set('rfq_prayer_log', next)
    return next
  }) }
  // A day the high-latitude rule could not settle carries a warning instead of times: the rows print no clock,
  // there is no countdown to the next prayer, and nothing is notified. A wrong time on the screen is the one
  // thing this must never do.
  const timesUsable = dayTimesUsable(prayers)
  const dated = getDatedPrayerState(prayers, prayerCalendar, prayerClock)
  const prayerToday = dated.today
  const nextPrayer = timesUsable ? dated.next : null
  const prayerProg = timesUsable ? dated.progress : null
  // The fasting reminder reads the same day the date line prints: Egypt's announced row in Egypt, the provider's
  // date elsewhere. On a day no announcement settles it says only that the day may be the edge of the month,
  // instead of suggesting a fast that could land on Eid.
  const todayHijri = prayerToday?.dateKey
    ? dayHijri({ dateKey: prayerToday.dateKey, calendarDay: prayerToday, snapshot: prayers })
    : { date: prayerToday?.hijri || '', resolved: false }
  const fasting = fastingForDay(todayHijri.date, prayerClock, prayers?.timezone, { unresolved: !todayHijri.resolved })
  // The date on this screen is the same date the home header shows: Egypt's announced month row when the place
  // is in Egypt, the provider's own date only when there is no row for the day. The provider and Dar al-Ifta
  // disagree by a day at the start of some months, and one screen must not say a different day than the other.
  const hijriLine = prayerToday?.dateKey
    ? hijriLineForDay({ dateKey: prayerToday.dateKey, calendarDay: prayerToday, snapshot: prayers })
    : hijriApiToWords(prayerToday?.hijri || '')

  const filteredSurahs = SURAHS.filter(s => !searchQ || s[1].includes(searchQ.trim()))
  const prayerNames = [['Fajr', wt("الفجر")], ['Sunrise', wt("الشروق")], ['Dhuhr', wt("الظهر")], ['Asr', wt("العصر")], ['Maghrib', wt("المغرب")], ['Isha', wt("العشاء")]]
  const fardNames = [['Fajr', wt("الفجر")], ['Dhuhr', wt("الظهر")], ['Asr', wt("العصر")], ['Maghrib', wt("المغرب")], ['Isha', wt("العشاء")]]
  const isBookmarked = bookmarks.includes(page)
  // A resume line exists only when the person actually read something. A fresh install used to be told
  // it would resume «الفاتحة · صفحة 1» it never opened.
  const readResume = readWirdResume()
  // The mushaf section opens in the reader, on the page the person left, and pulls that page's image from the CDN the
  // way it always has. The 604-page download is a secondary action inside the reader now: a tab that opens on a
  // download wall reads as "the mushaf was never built" to anyone who has not run it (Ahmed, 13 Dec).
  useEffect(() => {
    if (sub === 'quran' && !readingOpen) openPageFullScreen(readResume?.page || lastPage)
  }, [sub])
  // The mushaf card's one primary control, and the name the warning uses when it tells the person
  // which control to press. One expression, so the sentence can never point at a different button.
  const mushafPrimaryLabel = readResume ? wt("كمّل من هنا") : wt("افتح المصحف")
  const curSurahNum = topSurah || (pageMeta?.page === page ? pageMeta?.surahNum : 0) || surahForPage(page)
  const curSurahName = (SURAHS.find(x => x[0] === curSurahNum) || [])[1] || pageMeta?.surahName || wt("المصحف الشريف")
  const curJuz = juzForPage(page)
  const curAyahObj = pageMeta?.page === page ? pageMeta?.ayahs?.[activeAyahIdx] : null

  const customAdhkarList = Array.isArray(remoteCfg?.customAdhkar) ? remoteCfg.customAdhkar.filter(x => x && x.text && x.cat) : []
  const allAdhkar = [...ADHKAR, ...customAdhkarList.map((x, idx) => ({ id: x.id || `cust_${idx}`, cat: x.cat, text: x.text, count: Math.max(1, Number(x.count) || 1), ref: x.ref || wt("مضاف من إدارة رفيق") }))]
  const allAdhkarCats = Array.from(new Set([...ADHKAR_CATS, ...customAdhkarList.map(x => x.cat).filter(Boolean)]))
  const filteredAdhkar = allAdhkar.filter(a => {
    if (dhikrQ.trim()) return a.text.includes(dhikrQ.trim()) || (a.ref || '').includes(dhikrQ.trim()) || a.cat.includes(dhikrQ.trim())
    return a.cat === dhikrCat
  })
  const dhikrProgress = setProgress(filteredAdhkar, dhikrCounts)
  const catCompleted = !dhikrQ.trim() && isSetComplete(filteredAdhkar, dhikrCounts)

  const bumpTasbeeh = () => {
    // Every tap on the misbaha is a deliberate count, not a burst of nested handlers. The shared
    // haptic path drops anything inside 350 ms of the last buzz (utils/haptics.js), so counting
    // faster than about three a second went silent on some taps and not others - «أحياناً يعمل
    // وأحياناً ما يعملش». force bypasses that window for this one control; the user's level
    // (خفيف/متوسط/قوي/إيقاف) still applies.
    haptic(10, true)
    const next = tasbeeh + 1
    setTasbeeh(next)
    ls.set('rfq_tasbeeh_count', next)
  }

  const cycleReaderMode = () => {
    haptic(6)
    const order = ['day', 'sepia', 'night']
    const next = order[(order.indexOf(readerMode) + 1) % order.length]
    setReaderMode(next)
    ls.set('rafeeq_mushaf_mode', next)
    ls.set('rafeeq_mushaf_night', next === 'night' ? '1' : '0')
  }

  const tafsirModal = tafsirOpen && (
    <div onClick={() => setTafsirOpen(false)} className="fixed inset-0 z-[10001] flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4" dir="rtl">
      <div ref={tafsirDialog} role="dialog" aria-modal="true" aria-labelledby="tafsir-title" tabIndex={-1} onClick={e => e.stopPropagation()} className="rf-sheet-panel flex max-h-[84vh] w-full max-w-xl flex-col rounded-t-3xl bg-white p-4 shadow-2xl dark:bg-night-2 sm:rounded-3xl space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-softgray pb-2.5 dark:border-night-line">
          <div>
            <h3 id="tafsir-title" className="text-sm font-extrabold text-nile dark:text-mint"><BookOpen size={14} className="ml-1 inline-block align-[-2px]" aria-hidden="true"/>{" "}{englishUiText("تفسير آيات صفحة", lang)}{" "}{page} ({curSurahName})</h3>
            <p className="text-xs text-slate-500">{wt("اضغط على أي آية للاستماع لتلاوتها مباشرة بصوت القارئ المختار")}</p>
          </div>
          <button onClick={() => setTafsirOpen(false)} className="rounded-xl bg-slate-100 p-1.5 dark:bg-night"><X size={16} /></button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {TAFSIR_EDITIONS.map(ed => (
              <button
                key={ed.id}
                onClick={() => { setTafsirEdition(ed.id); ls.set('rafeeq_tafsir_ed', ed.id) }}
                className={'rounded-xl px-3 py-1.5 text-xs font-bold ' + (tafsirEdition === ed.id ? 'bg-brand text-white' : 'bg-paper text-nile dark:bg-night dark:text-slate-300')}
              >
                {ed.name}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))} className="rounded-lg bg-paper px-2.5 py-1 text-xs font-bold disabled:opacity-40 dark:bg-night">{englishUiText("ص", lang)}{" "}{Math.max(1, page - 1)}</button>
            <button disabled={page >= 604} onClick={() => setPage(p => Math.min(604, p + 1))} className="rounded-lg bg-paper px-2.5 py-1 text-xs font-bold disabled:opacity-40 dark:bg-night">{englishUiText("ص", lang)}{" "}{Math.min(604, page + 1)}</button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {loadingTafsir ? (
            <p className="py-8 text-center text-xs text-slate-500">{englishUiText("جاري تحميل تفسير الصفحة", lang)}{" "}{page}...</p>
          ) : tafsirData.length ? (
            tafsirData.map((item, idx) => (
              <div key={`${item.sura}_${item.n}_${idx}`} className="rounded-2xl border border-softgray bg-paper p-3 text-xs space-y-1.5 dark:border-night-line dark:bg-night">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-brand/15 px-2.5 py-0.5 text-xs font-extrabold text-brand-ink dark:text-mint">{item.surahName}{" "}{englishUiText("· آية", lang)}{" "}{item.n}</span>
                  <button
                    type="button"
                    onClick={() => playSpecificAyah({ sura: item.sura, n: item.n, surah: item.surahName }, idx, 'ayah')}
                    className="inline-flex items-center gap-1 rounded-lg bg-brand px-2.5 py-1 text-xs font-bold text-white"
                  >
                    <Volume2 size={12} /> {wt("استمع للآية")}
                  </button>
                </div>
                {item.uthmani && <p className="text-sm font-bold leading-8 text-nile dark:text-white" style={{ fontFamily: "'Amiri', serif" }}>{item.uthmani}</p>}
                <p className="leading-6 text-slate-700 dark:text-slate-300">{item.tafsir}</p>
              </div>
            ))
          ) : (
            <p className="py-6 text-center text-xs text-slate-500">{wt("تعذر جلب التفسير حالياً — تأكد من الاتصال بالإنترنت لمرة واحدة ليتم حفظه تلقائياً.")}</p>
          )}
        </div>
        <SourcesLink lang={lang} className="text-xs" />
      </div>
    </div>
  )

  const renderReader = () => {
    const night = readerNight
    const sepia = readerMode === 'sepia'
    const dim = appDark && !night
    const darkShell = night || appDark
    // Brightness multiplies whichever mode is on instead of becoming a fourth mode: the night look keeps its
    // invert and hue rotation, the paper look keeps its sepia, and the number moves both.
    const bright = Math.max(60, Math.min(130, readerBright)) / 100
    const pageFilter = night
      ? `brightness(${(bright * 0.95).toFixed(2)}) contrast(1.25) invert(0.92) hue-rotate(180deg)`
      : dim
        ? `brightness(${(bright * 0.84).toFixed(2)}) contrast(0.94) sepia(0.18)`
        : `brightness(${bright.toFixed(2)})`
    const bgClass = darkShell ? 'bg-[#091A1D] text-[#E8F0EE]' : sepia ? 'bg-[#F5E9D3] text-[#2B1E12]' : 'bg-[#FFFDF7] text-[#1A1A1A]'
    const directCandidates = mushafDirectImageCandidates(page)
    // The cropped page or nothing. Falling back to the raw CDN file here painted the uncropped spread for as long as
    // the cropped page took to arrive - on a slow link, the whole time the reader was open - and it also made the
    // spinner unreachable, because the src was never empty.
    const activeImgSrc = blobUrl || (rawPage ? (directCandidates[imgCandidateIdx] || directCandidates[0]) : null)

    const startLongPressAyah = (a, idx) => {
      // A reciter with no per-ayah set says so instead of reciting the ayah in another voice.
      if (!reciterHasAyahs(reciter)) {
        setAudioErr(wt("هذا القارئ متاح للسورة كاملة فقط. اختر قارئاً آخر لتلاوة آية واحدة."))
        return
      }
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = setTimeout(() => {
        haptic(20)
        // One ayah, in the reciter chosen under the page. The queue (the rest of the page, then the next page)
        // belongs to «تلاوة الصفحة», not to a press on a single ayah.
        playSpecificAyah(a, idx, 'ayah')
      }, 460)
    }
    const cancelLongPressAyah = () => {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current)
        longPressTimerRef.current = null
      }
    }

    const readerEl = (
      <div ref={readerDialog} role="dialog" aria-modal="true" aria-label={en?'Mushaf reader':wt("قارئ المصحف")} tabIndex={-1} className={'fixed inset-0 z-[9999] flex flex-col ' + bgClass} dir="rtl">
        {readerControls && (
          <div className={'fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-1 border-b px-2 py-1.5 text-xs font-bold backdrop-blur-md ' + (darkShell ? 'border-white/10 bg-[#091A1D]/90' : sepia ? 'border-amber-300/70 bg-[#F5E9D3]/90' : 'border-amber-200/70 bg-white/90')}>
            {/* The header has one row at 360px and the surah/page line was getting zero width behind these buttons:
                the reader could not see where he was without scrolling. Every control here is now the size of what it
                has to say, and the line between them gets the rest. */}
            <button onClick={() => { setReadingOpen(false); stopAudioRef.current?.() }} aria-label={wt("رجوع")} title={wt("رجوع")} className={'inline-flex shrink-0 items-center rounded-lg px-1.5 py-1 ' + (darkShell ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-700')}>
              <ArrowRight size={16} />
            </button>
            {/* Surah and page, the two things a reader needs; the juz stays in the tooltip and in the page's own header,
                because at 360px it was the part that pushed the page number into an ellipsis. */}
            <div className="min-w-0 flex-1 text-center truncate px-0" title={wt("{surah} · صفحة {page} · الجزء {juz}", {surah: (curSurahName), page: (page), juz: (curJuz)})}>
              <span className={'text-xs font-extrabold ' + (darkShell ? 'text-mint' : 'text-nile')}>{curSurahName}</span>
              <span className={'mx-1 text-xs ' + (darkShell ? 'text-white/60' : 'text-slate-500')}>{englishUiText("· ص", lang)}{" "}{page}</span>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              {/* The label names the view that is showing, not the one a tap would give. Two buttons in this row both
                  read as selected («آيات الصفحة» white inside a pill, «التفسير» teal with a book) while the screen was
                  the mushaf image, so nothing said which view was on. One tinted button, the rest grey. */}
              <button
                type="button"
                onClick={() => setShowAyahOverlay(v => !v)}
                aria-pressed={!showAyahOverlay}
                aria-label={showAyahOverlay ? wt("آيات الصفحة") : wt("صورة المصحف")}
                title={showAyahOverlay ? wt("آيات الصفحة") : wt("صورة المصحف")}
                className="whitespace-nowrap rounded-lg border border-brand bg-brand px-1.5 py-1 text-xs font-extrabold text-white"
              >
                {showAyahOverlay ? wt("آيات") : wt("صورة")}
              </button>
              <button
                type="button"
                onClick={() => setTafsirOpen(true)}
                className={'whitespace-nowrap rounded-lg border px-1.5 py-1 text-xs font-extrabold ' + (darkShell ? 'border-white/20 bg-white/10 text-mint' : 'border-amber-200 bg-white text-slate-700')}
              ><BookOpen size={14} className="ml-1 inline-block align-[-2px]" aria-hidden="true"/> {wt("تفسير")}</button>
              <button
                type="button"
                onClick={cycleReaderMode}
                aria-label={wt("وضع القراءة: ") + (night ? wt("ليلي") : sepia ? wt("ورقي") : wt("نهاري"))}
                title={wt("وضع القراءة: ") + (night ? wt("ليلي") : sepia ? wt("ورقي") : wt("نهاري"))}
                className={'inline-flex shrink-0 items-center rounded-lg border px-1.5 py-1 ' + (darkShell ? 'border-white/20 bg-white/10 text-mint' : 'border-amber-200 bg-white text-slate-700')}
              >{night ? <Moon size={14} aria-hidden="true" /> : sepia ? <SunMedium size={14} aria-hidden="true" /> : <Sun size={14} aria-hidden="true" />}</button>
              <button type="button" onClick={() => toggleBookmark(page)} aria-label={wt("علامة مرجعية")} className={'rounded-lg border p-1 ' + (isBookmarked ? 'border-brass-deep bg-brass-deep/15 text-brass-deep' : (darkShell ? 'border-white/20 bg-white/10 text-white/70' : 'border-amber-200 bg-white text-slate-500'))}>
                <Bookmark size={13} fill={isBookmarked ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>
        )}

        <div
          onTouchStart={e => { touchXRef.current = e.touches?.[0]?.clientX ?? null }}
          onTouchEnd={e => {
            if (touchXRef.current === null) return
            const dx = (e.changedTouches?.[0]?.clientX ?? touchXRef.current) - touchXRef.current
            touchXRef.current = null
            if (dx > 45) setPage(p => Math.min(604, p + 1))
            else if (dx < -45) setPage(p => Math.max(1, p - 1))
          }}
          onClick={() => setReaderControls(v => !v)}
          // The column is the page: no card, no frame, no aspect ratio. 5% of the screen is the only margin left on
          // each side, which puts the text at 90% of the width - big, but not touching the edge («زوّد شوية وسيب
          // هوامش»). Pages whose column is taller than the screen scroll vertically instead of shrinking.
          ref={readerScrollRef}
          style={{ paddingBottom: readerControls ? readerBarH + 8 : 0 }}
          className={'flex h-full w-full flex-1 flex-col items-center overflow-y-auto overflow-x-hidden select-none touch-pan-y transition-all px-[5%] ' + (readerControls ? 'pt-11' : 'py-0') + ' ' + bgClass}
        >
          {loadingPage && !activeImgSrc ? (
            <div className="text-center space-y-2">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
              <p className={'text-xs font-bold ' + (darkShell ? 'text-white/70' : 'text-slate-500')}>{englishUiText("جاري تحميل صفحة", lang)}{" "}{page}{" "}{englishUiText("من مصحف المدينة...", lang)}</p>
            </div>
          ) : !svgFailed && !showAyahOverlay && activeImgSrc ? (
            <div
              // No border, no radius, no padding: the column runs to both edges of the screen, and the page's own
              // shape decides the height. A card that fitted the screen height letterboxed the page, and the bands
              // of card colour above and below it were the empty patches Ahmed was pointing at.
              // my-auto, not justify-center: auto margins centre the page in the space above the controls when it
              // fits, and collapse to nothing when it does not, so a page taller than the screen still scrolls from
              // its first line instead of hiding the top.
              className={'my-auto w-full ' + (night ? 'bg-[#0D2226]' : dim ? 'bg-[#E7DCC4]' : sepia ? 'bg-[#FBF3E4]' : 'bg-[#FFFDF9]')}
            >
              <div className="relative w-full">
                <img
                  src={activeImgSrc}
                  onTouchStart={() => { if (pageMeta?.ayahs?.[activeAyahIdx]) startLongPressAyah(pageMeta.ayahs[activeAyahIdx], activeAyahIdx) }}
                  onTouchEnd={cancelLongPressAyah}
                  onTouchMove={cancelLongPressAyah}
                  onMouseDown={() => { if (pageMeta?.ayahs?.[activeAyahIdx]) startLongPressAyah(pageMeta.ayahs[activeAyahIdx], activeAyahIdx) }}
                  onMouseUp={cancelLongPressAyah}
                  onMouseLeave={cancelLongPressAyah}
                  onError={() => {
                    if (blobUrl) {
                      setBlobUrl(null)
                      setImgCandidateIdx(0)
                    } else if (imgCandidateIdx < directCandidates.length - 1) {
                      setImgCandidateIdx(i => i + 1)
                    } else {
                      setSvgFailed(true)
                    }
                  }}
                  alt={wt("صفحة {page} من مصحف المدينة", {page: (page)})}
                  draggable={false}
                  className="block h-auto w-full"
                  style={{ filter: pageFilter }}
                />
              </div>

            </div>
          ) : pageMeta?.ayahs?.length ? (
            <div className={'mx-auto max-h-full overflow-y-auto max-w-xl rounded-2xl border-2 p-4 text-right leading-10 shadow-sm ' + (night ? 'border-mint/30 bg-[#132226]' : dim ? 'border-brass-deep/50 bg-[#E7DCC4]' : 'border-brass-deep/50 bg-[#FFFDF7]')} style={{ fontFamily: "'Amiri', serif" }}>
              <div className={'mb-2 flex items-center justify-between rounded-xl border px-3 py-1 text-xs font-bold ' + (night ? 'border-mint/20 bg-white/5 text-mint' : dim ? 'border-brass-deep/40 bg-[#EFE3C8] text-nile' : 'border-brass-deep/40 bg-[#FBF6E9] text-nile')}>
                <span>{curSurahName}{" "}{englishUiText("(اضغط مطولاً على أي آية لتشغيل تلاوتها)", lang)}</span>
                <span>{englishUiText("ص", lang)}{" "}{page}</span>
              </div>
              <p className={'text-lg leading-[2.3] ' + (night ? 'text-[#E8F0EE]' : 'text-[#1A1A1A]')}>
                {pageMeta.ayahs.map((a, i) => (
                  <span
                    key={i}
                    onTouchStart={() => startLongPressAyah(a, i)}
                    onTouchEnd={cancelLongPressAyah}
                    onTouchMove={cancelLongPressAyah}
                    onMouseDown={() => startLongPressAyah(a, i)}
                    onMouseUp={cancelLongPressAyah}
                    onMouseLeave={cancelLongPressAyah}
                    onContextMenu={e => { e.preventDefault(); e.stopPropagation(); playSpecificAyah(a, i, 'ayah') }}
                    className={'cursor-pointer rounded px-0.5 transition-colors ' + (playingAudio && activeAyahIdx === i ? 'bg-brand/20 text-brand font-bold' : '')}
                  >
                    {a.t} <span className={'mx-1 inline-flex h-5 w-5 items-center justify-center rounded-full border text-xs font-bold ' + (night ? 'border-mint/40 text-mint' : 'border-brass-deep/50 text-brand')}>{ayahNumber(a.n)}</span>{' '}
                  </span>
                ))}
              </p>
            </div>
          ) : (
            <div className={'max-w-sm rounded-2xl border p-5 text-center ' + (darkShell ? 'border-white/15 bg-white/5' : 'border-amber-200 bg-white/80')}>
              <BookOpen size={25} className={'mx-auto ' + (darkShell ? 'text-mint' : 'text-brass-deep')} />
              <p className={'mt-2 text-sm font-bold ' + (darkShell ? 'text-mint' : 'text-nile')}>{wt("تعذر تحميل الصفحة بدون إنترنت")}</p>
              <p className={'mt-1 text-xs leading-6 ' + (darkShell ? 'text-white/60' : 'text-slate-500')}>{wt("تأكد من الاتصال بالإنترنت أو نزّل الصفحات من قائمة المصحف.")}</p>
              <button onClick={e => { e.stopPropagation(); startDownload(1, 604) }} disabled={dlState.busy} className={'mt-2 inline-flex items-center gap-1 rounded-xl border px-4 py-2 text-xs font-bold disabled:opacity-60 ' + (darkShell ? 'border-white/20 bg-white/10 text-mint' : 'border-amber-300 bg-white text-amber-900')}>
                <Download size={13} aria-hidden="true" />{dlState.busy ? wt("بيتحمّل {n} / 604", {n: (cachedCount)}) : wt("تحميل للاستخدام بدون نت")}
              </button>
              <button onClick={e => { e.stopPropagation(); setSvgFailed(false); setImgCandidateIdx(0); setPageRetry(v => v + 1) }} className="mt-3 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white">{wt("إعادة المحاولة")}</button>
            </div>
          )}
        </div>

        {readerControls && (
          <div ref={readerBarRef} className={'fixed inset-x-0 bottom-0 z-20 space-y-1 border-t px-2.5 py-1.5 text-xs backdrop-blur-md ' + (darkShell ? 'border-white/10 bg-[#091A1D]/90 text-white' : 'border-amber-200/70 bg-white/90 text-slate-800')}>
            {/* Brightness sits in the bar, not in the header: the header row already carries the title and four
                controls, and a fifth pushes «الكهف · ص 293» into an ellipsis at 360px. The bar measures itself, so a
                row here costs the scroller exactly its own height and the last line of the page stays reachable. */}
            <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
              <Sun size={13} aria-hidden="true" className="shrink-0 opacity-70" />
              <input
                type="range"
                min="60"
                max="130"
                step="5"
                value={readerBright}
                onChange={e => setBrightness(e.target.value)}
                aria-label={wt("سطوع صفحة المصحف")}
                data-testid="mushaf-brightness"
                className="h-6 min-w-0 flex-1 accent-brand"
              />
              <span className="rf-num w-9 shrink-0 text-center text-xs font-bold">{readerBright}%</span>
            </div>
            {/* His interaction, 9 Dec: a long press on an ayah recites that ayah in the chosen reciter's voice, and
                nothing else on the page answers a press. The two pickers that used to sit here, a «تلاوة آية» grid of
                numbers and a «اختر آية» select, asked the reader to choose an ayah by its number instead of touching
                it. The page is the picker now, and the reciter stays where it was, under the page. */}
            <div className="flex items-center justify-between gap-1.5">
              <span className="min-w-0 truncate text-xs font-bold text-brand dark:text-mint">
                {playingAudio && curAyahObj ? wt("يتلو آية {n} ({surah})", {n: (curAyahObj.n), surah: (curSurahName)}) : wt("اضغط مطولاً على أي آية تسمعها")}
              </span>
              <button
                type="button"
                onClick={() => { const next = playMode === 'page' ? 'surah' : 'page'; setPlayMode(next); ls.set('rafeeq_quran_play_mode', next) }}
                className={'shrink-0 whitespace-nowrap rounded-lg border px-2 py-0.5 text-xs font-bold ' + (darkShell ? 'border-white/20 bg-white/10 text-mint' : 'border-amber-200 bg-white text-nile')}
              >
                {playMode === 'page' ? wt("تلاوة الصفحة") : wt("تلاوة السورة")}
              </button>
            </div>
            <div className="flex items-center justify-between gap-1.5">
              <button disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))} className={'inline-flex shrink-0 items-center gap-0.5 rounded-lg px-2.5 py-1 font-bold shadow-sm disabled:opacity-40 ' + (darkShell ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-800')}>
                <ChevronRight size={13} />{wt("السابقة")}
              </button>
              <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5">
                <select value={reciter} onChange={e => { setReciter(e.target.value); ls.set('rafeeq_reciter', e.target.value) }} className={'min-w-0 w-full rounded-lg border px-2 py-1 text-xs font-bold ' + (darkShell ? 'border-white/20 bg-[#0D2226] text-white' : 'border-amber-200 bg-white text-slate-800')}>
                  {RECITERS.map(r => <option key={r.id} value={r.id}>{r.name.replace(/\s*\(.*\)$/, '')}</option>)}
                </select>
              </div>
              <button disabled={page >= 604} onClick={() => setPage(p => Math.min(604, p + 1))} className={'inline-flex shrink-0 items-center gap-0.5 rounded-lg px-2.5 py-1 font-bold shadow-sm disabled:opacity-40 ' + (darkShell ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-800')}>
                {wt("التالية")}<ChevronLeft size={13} />
              </button>
            </div>
            {/* The download lives here now: an explicit action with its own progress, resumable exactly as before,
                and never the thing a person has to do before reading. */}
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                data-testid="mushaf-download-in-reader"
                disabled={dlState.busy || cachedCount >= 604}
                onClick={() => startDownload(1, 604)}
                className={'inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-bold disabled:opacity-60 ' + (darkShell ? 'border-white/20 bg-white/10 text-mint' : 'border-amber-200 bg-amber-50 text-amber-900')}
              >
                <Download size={12} aria-hidden="true" />
                {dlState.busy ? wt("بيتحمّل {n} / 604", {n: (cachedCount)}) : cachedCount >= 604 ? wt("محفوظ للاستخدام بدون نت") : wt("تحميل للاستخدام بدون نت")}
              </button>
              <span className="min-w-0 truncate text-xs font-bold text-slate-500 dark:text-slate-400">{cachedCount > 0 && cachedCount < 604 ? wt("{n} / 604 صفحة محفوظة", {n: (cachedCount)}) : ''}</span>
            </div>
            <button type="button" onClick={toggleSurahAudio} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-extrabold text-white shadow-sm">
              {playingAudio ? <Square size={18} fill="currentColor" /> : <Play size={18} />}
              {playingAudio ? wt("إيقاف التلاوة") : wt("استماع للتلاوة")}
            </button>
          </div>
        )}
        {tafsirModal && createPortal(tafsirModal, document.body)}

      </div>
    )
    return typeof document !== 'undefined' ? createPortal(readerEl, document.body) : readerEl
  }

  return <>
    <MushafOfflineBar lang={lang}/>
    {audioErr && <p role="status" className="mb-2 text-center text-xs font-bold text-amber-600">{audioErr}</p>}
    {/* The floating «إيقاف التلاوة» pill that sat over the screen is gone (Ahmed, 9 Dec). There is one stop, in the
        reader's own bottom bar, where the sound and the page are; the recitation cannot outlive the reader either,
        because closing it already stops the audio. A second control floating over the app was a third answer to
        the same question. */}
    <audio ref={quranAudioRef} preload="none" onEnded={handleAudioEnded} />
        {/* An error, a clean end and a stall are the same fact to the person: the sound stopped. Another server
            first; the stop inside radioDropped is for the case where the whole list is spent. */}
        <audio ref={radioRef} preload="none" data-testid="radio-audio" onError={radioDropped} onEnded={radioDropped} onStalled={radioStalled} onPlaying={radioRecovered} />
    {readingOpen ? renderReader() : <div className="space-y-4">
      <SectionSwitch scroll compact label={en?'Worship sections':wt("أقسام العبادات")} value={sub} onChange={key=>{haptic(6);setSub(key)}}
        options={ [['prayers',wt("المواقيت")],['quran',wt("المصحف")],['adhkar',en?'Adhkar':wt("الأذكار")],['radio',wt("الاستماع")],['tasbih',wt("المسبحة")]] } />

      {sub === 'quran' && (
        <div className="rf-pane-in space-y-3">
          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
            {/* 9 Dec, second pass (Ahmed): the primary sat in a row beside two secondary buttons and a paragraph, so the
                eye started on «التفسير الميسر» and «إعدادات والتحميل». The card reads in the order it is used now:
                the line about the mushaf, then «افتح المصحف» full width, then the quiet full download, then the two
                secondary controls. */}
            <p className="min-w-0 text-start text-xs leading-5 text-slate-500 dark:text-slate-400">
                {cachedCount === 0 && !dlState.busy ? wt("المصحف كامل، أوفلاين بعد أول تحميل") : wt("استكمال القراءة والتدبر")} · {readResume ? wt("كمّل من {label}", {label: (wirdResumeLabel(readResume))}) : wt("هتبدأ من الفاتحة")} · {cachedCount > 0 ? wt("{count} أوفلاين", {count: (arabicCount(cachedCount, PAGE_COUNT, { dropDigitForOneTwo: true }))}) : wt("حمّل جزءاً للقراءة بدون إنترنت")}
              </p>
            <button onClick={() => openPageFullScreen(readResume?.page || lastPage)} className="mt-3 inline-flex w-full items-center justify-center rounded-2xl bg-brand px-5 py-3 text-sm font-extrabold text-white shadow-sm">{mushafPrimaryLabel}</button>
            {cachedCount === 0 && !dlState.busy && (
              <>
                <p className="mt-2 text-start text-xs leading-5 text-slate-400">{wt("حمّل الـ604 صفحة مرة واحدة (يُفضل على واي فاي) واقرأ بعدها من غير نت. لو التحميل اتقطع، دوس نفس الزرار وهيكمّل من حيث وقف — المحفوظ مش بيضيع.")}</p>
                {/* 9 Dec, the eye pass: while nothing was cached the card showed two download buttons of near-equal weight - the
                    filled primary above and this bordered one - and a first-time reader could not tell what the difference
                    was. The primary stays the one action; this is the quiet alternative under the line that explains it. */}
                <button onClick={() => startDownload(1, 604)} className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-brand underline underline-offset-2 dark:text-mint"><Download size={12} aria-hidden="true"/> {wt("تحميل المصحف كاملاً دلوقتي")}</button>
              </>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={() => { setPage(lastPage); setTafsirOpen(true) }} className="inline-flex items-center gap-1.5 rounded-2xl border border-softgray bg-cream px-3 py-2 text-xs font-extrabold text-brand-ink dark:border-night-line dark:bg-night dark:text-mint"><BookOpen size={14} aria-hidden="true"/> {wt("التفسير الميسر")}</button>
              <button onClick={() => setShowTools(v => !v)} className="rounded-2xl border border-softgray bg-cream px-3 py-2 text-xs font-bold text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300">{showTools ? wt("إخفاء الإعدادات") : wt("إعدادات والتحميل")}</button>
            </div>
            <MushafLinkNote lang={lang} label={mushafPrimaryLabel} show={mushafLinkNoteShown({ known: linkKnown, cachedPages: cachedCount, busy: dlState.busy, online })} />
            <SourcesLink lang={lang} className="text-xs" />
            {showTools && <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-softgray pt-3 dark:border-night-line">
              <select value={reciter} onChange={e => { setReciter(e.target.value); ls.set('rafeeq_reciter', e.target.value) }} className="flex-1 rounded-xl border border-slate-200 bg-cream px-2.5 py-2 text-xs dark:border-night-line dark:bg-night">
                {RECITERS.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <input value={jumpInput} onChange={e => setJumpInput(e.target.value)} type="number" min="1" max="604" placeholder={wt("صفحة 1-604")} className="w-24 rounded-xl border border-slate-200 bg-cream px-2.5 py-2 text-xs dark:border-night-line dark:bg-night" />
              <button onClick={() => { const n = Number(jumpInput); if (n >= 1 && n <= 604) { setJumpInput(''); openPageFullScreen(n) } }} className="rounded-xl bg-navy px-3 py-2 text-xs font-bold text-white">{wt("فتح")}</button>
            </div>}
          </div>

          {showTools && <div className="rounded-3xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold">{wt("التحميل مرة واحدة للقراءة بدون إنترنت — لو اتقطع يكمّل من حيث وقف")}</span>
              <span className="text-xs font-bold text-emerald">{cachedCount}{" "}{englishUiText("/ 604 صفحة محفوظة", lang)}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select value={juzPick} onChange={e => setJuzPick(Number(e.target.value))} className="rounded-xl border border-softgray bg-cream px-2.5 py-2 text-xs dark:border-night-line dark:bg-night">
                {JUZ_START_PAGES.map((_, idx) => <option key={idx + 1} value={idx + 1}>{englishUiText("الجزء", lang)}{" "}{idx + 1}</option>)}
              </select>
              <button
                disabled={dlState.busy}
                onClick={() => {
                  const start = JUZ_START_PAGES[juzPick - 1]
                  const end = juzPick < 30 ? JUZ_START_PAGES[juzPick] - 1 : 604
                  startDownload(start, end)
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400"
              >
                <Download size={13} /> {wt("تحميل الجزء")}
              </button>
              <button disabled={dlState.busy} onClick={() => startDownload(1, 604)} className="rounded-xl bg-navy px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
                {wt("تحميل المصحف كاملاً")}
              </button>
              {dlState.busy && (
                <button onClick={() => stopMushafRun()} className="rounded-xl bg-coral px-3 py-2 text-xs font-bold text-white">{wt("إيقاف")}</button>
              )}
              {cachedCount > 0 && !dlState.busy && (
                <button onClick={() => clearMushafCache().then(() => setCachedCount(0))} className="rounded-xl bg-softgray p-2 text-slate-600 dark:bg-night-line dark:text-softgray" aria-label={wt("مسح الكاش")}><Trash2 size={14} /></button>
              )}
            </div>
            {dlState.total > 0 && !runAuto && (
              <div className="mt-2.5 space-y-1">
                <div className="h-2 overflow-hidden rounded-full bg-softgray dark:bg-night">
                  <div className="h-full bg-brand transition-all" style={{ width: `${Math.round((dlState.done / dlState.total) * 100)}%` }} />
                </div>
                <p className="text-xs text-slate-500">{englishUiText("تم تحميل", lang)}{" "}{dlState.done}{" "}{englishUiText("من", lang)}{" "}{dlState.total}{" "}{englishUiText("صفحة", lang)}{" "}{dlState.failed ? wt("(تعذر {n})", {n: (dlState.failed)}) : ''}</p>
              </div>
            )}
          </div>}

          {!!bookmarks.length && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-white p-3 shadow-sm dark:bg-night-2">
              <span className="text-xs font-bold text-gold">{wt("علامات مرجعية:")}</span>
              {bookmarks.map(p => (
                <button key={p} onClick={() => openPageFullScreen(p)} className="rounded-lg bg-gold/15 px-2.5 py-1 text-xs font-bold text-gold">{englishUiText("صفحة", lang)}{" "}{p}</button>
              ))}
            </div>
          )}

          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
            <h3 className="text-xs font-extrabold text-nile dark:text-white">{wt("انتقال سريع للسورة أو الجزء أو الصفحة")}</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select onChange={e => { const p = Number(e.target.value); if (p) openPageFullScreen(p) }} defaultValue="" className="rounded-2xl border border-softgray bg-cream px-3 py-2.5 text-xs font-bold dark:border-night-line dark:bg-night">
                <option value="" disabled>{wt("اختر السورة للفتح مباشرة...")}</option>
                {SURAHS.map(s => <option key={s[0]} value={SURAH_START_PAGES[s[0] - 1] || 1}>{s[0]}. {s[1]} ({s[3]}{" "}{englishUiText("· ص", lang)}{" "}{SURAH_START_PAGES[s[0] - 1] || 1})</option>)}
              </select>
              <select onChange={e => { const j = Number(e.target.value); if (j) openPageFullScreen(JUZ_START_PAGES[j - 1]) }} defaultValue="" className="rounded-2xl border border-softgray bg-cream px-3 py-2.5 text-xs font-bold dark:border-night-line dark:bg-night">
                <option value="" disabled>{wt("اختر الجزء (1 – 30)...")}</option>
                {JUZ_START_PAGES.map((p, idx) => <option key={idx} value={idx + 1}>{englishUiText("الجزء", lang)}{" "}{idx + 1}{" "}{englishUiText("(ص", lang)}{" "}{p})</option>)}
              </select>
            </div>
            <div className="rf-field flex items-center gap-2 rounded-xl border border-softgray bg-cream px-3 py-2 dark:border-night-line dark:bg-night">
              <Search size={15} className="text-slate-400" />
              <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder={wt("أو ابحث باسم السورة...")} className="w-full bg-transparent text-xs outline-none" />
            </div>
            {searchQ.trim() && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {filteredSurahs.map(s => (
                  <button key={s[0]} onClick={() => openPageFullScreen(SURAH_START_PAGES[s[0] - 1] || 1)} className="flex items-center justify-between rounded-2xl border border-softgray bg-cream px-3 py-2.5 text-right text-xs font-bold hover:border-emerald/40 dark:border-night-line dark:bg-night">
                    <span>{s[0]}. {s[1]}</span>
                    <span className="text-xs text-slate-500">{englishUiText("ص", lang)}{" "}{SURAH_START_PAGES[s[0] - 1] || 1}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {tafsirModal && createPortal(tafsirModal, document.body)}

        </div>
      )}

      {sub === 'prayers' && (
        <div className="rf-pane-in space-y-3">
          {prayerProg && (
            <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2">
              {prayerProg && (
                <div>
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="min-w-0 truncate">{englishUiText("الصلاة القادمة:", lang)}{" "}{prayerProg.nextLabel}</span>
                    <span className={'shrink-0 whitespace-nowrap tabular-nums '+(prayerProg.minsLeft <= 15 ? 'font-bold text-amber-700 dark:text-amber-300' : '')} style={prayerProg.minsLeft <= 15 ? undefined : { color: 'rgb(var(--rf-brand-text))' }}>{remainingAr(prayerProg.minsLeft)}</span>
                  </div>
                  {/* #f1f5f9 on a white card is 1.1:1, so the unfilled part read as a broken white notch instead of a
                      track. Neutral grey, not the brand colour: the fill turns amber in the last 15 minutes. */}
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-300 dark:bg-white/15">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${prayerProg.pct}%`, backgroundColor: prayerProg.minsLeft <= 15 ? '#D9A93E' : 'rgb(var(--c-brand))' }} />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
            {/* The title shared this row with the country picker, so at 390px it was squeezed into a 128px column and
                wrapped to two lines, and the two pickers sat in a 62% column while the town list under them was full
                width. One column: the title on its own line, every list the same width. */}
            <div className="mb-3 flex flex-col gap-2">
              <div className="min-w-0">
                <h3 className="flex items-center gap-2 font-bold"><Clock size={18} className="text-emerald" />{wt("مواقيت الصلاة")}</h3>
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <label htmlFor="rfq-prayer-country" className="text-[13px] font-bold text-slate-500 dark:text-slate-400">{wt("الدولة")}</label>

                <select id="rfq-prayer-country" aria-label={wt("دولة مواقيت الصلاة")} value={shownCountry} onChange={e => {
                  const value = e.target.value
                  setCountry(value)
                  setCountryCity(''); ls.set('rafeeq_prayer_country_city', '')
                  if (value) { ls.set('rafeeq_prayer_country', value); ls.set('rafeeq_prayer_city_mode', 'country'); setCity('') }
                  else { ls.set('rafeeq_prayer_country', ''); ls.set('rafeeq_prayer_city_mode', 'auto') }
                }} className="w-full min-w-0 truncate rounded-xl border border-softgray bg-cream px-2.5 py-1.5 text-xs dark:border-night-line dark:bg-night">
                  <option value="">{wt("حسب موقعي")}</option>
                  <option value="EG">{wt("مصر (محافظات ومدن)")}</option>
                  <optgroup label={wt("دول أخرى")}>
                    {PRAYER_COUNTRIES.filter(c => c.code !== 'EG' || c.code === shownCountry).map(c => (
                      <option key={c.code} value={c.code}>{c.name}</option>
                    ))}
                  </optgroup>
                </select>

                {shownCountry && shownCountry !== 'EG' && prayerCountryCities(shownCountry).length > 0 && (
                  <>
                    <label htmlFor="rfq-prayer-country-city" className="text-[13px] font-bold text-slate-500 dark:text-slate-400">{wt("المدينة")}</label>
                    <select id="rfq-prayer-country-city" aria-label={wt("مدينة مواقيت الصلاة جوه الدولة")} value={shownCountryCity} onChange={e => {const value=e.target.value;setCountryCity(value);ls.set('rafeeq_prayer_country_city',value)}} className="w-full min-w-0 truncate rounded-xl border border-softgray bg-cream px-2.5 py-1.5 text-xs dark:border-night-line dark:bg-night">
                      <option value="">{!country && deviceCityLabel ? deviceCityLabel : (PRAYER_COUNTRIES.find(c => c.code === shownCountry)?.city || wt("حسب موقعي"))}</option>
                      {prayerCountryCities(shownCountry).map(c => (
                        <option key={c.ar} value={c.ar}>{c.ar}</option>
                      ))}
                    </select>
                  </>
                )}
                {shownCountry && shownCountry !== 'EG' && prayerCountryCities(shownCountry).length === 0 && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">{wt("البلد دي معروضة بمدينتها الأكبر، مفيش قايمة مدن ليها.")}</p>
                )}
                {(!shownCountry || shownCountry === 'EG') && (
                  <>
                    <label htmlFor="rfq-prayer-gov" className="text-[13px] font-bold text-slate-500 dark:text-slate-400">{wt("المحافظة")}</label>
                    <select id="rfq-prayer-gov" aria-label={wt("مدينة مواقيت الصلاة")} value={shownCountry && shownCountry !== 'EG' ? '' : cityGov} onChange={e => {const value=e.target.value;setCountry('');ls.set('rafeeq_prayer_country','');setCity(value);ls.set('rafeeq_prayer_city_mode',value?'manual':'auto');if(value)ls.set('rafeeq_prayer_city',value)}} className="w-full min-w-0 truncate rounded-xl border border-softgray bg-cream px-2.5 py-1.5 text-xs dark:border-night-line dark:bg-night">
                      <option value="">{usingFallbackLocation(prayers, country, city) ? wt("{place} (افتراضي)", {place: (prayers.gov || wt("القاهرة"))}) : wt("حسب موقعي")}</option>
                      {PRAYER_CITIES.map(([v, l]) => (
                        <option key={v} value={v}>{l}</option>
                      ))}
                    </select>
                  </>
                )}
              </div>
            </div>
            {cityTowns.length > 0 && (
              <div className="mb-2 flex flex-col gap-1">
                <label htmlFor="rfq-prayer-town" className="text-[13px] font-bold text-slate-500 dark:text-slate-400">{wt("المدينة")}</label>
                <select id="rfq-prayer-town" aria-label={wt("مدينة المواقيت جوه المحافظة")} value={prayerTownGov(city)?city:''} onChange={e => {const value=e.target.value||cityGov;setCity(value);ls.set('rafeeq_prayer_city_mode','manual');ls.set('rafeeq_prayer_city',value)}} className="w-full truncate rounded-xl border border-softgray bg-cream px-2.5 py-1.5 text-xs dark:border-night-line dark:bg-night">
                  <option value="">{prayerCityLabel(cityGov)}</option>
                  {cityTowns.map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>
            )}
            {/* 9 Dec, the eye pass (Ahmed): the method line and «غيّر الطريقة» sat on the prayer screen every day,
                reading as a paragraph about AlAdhan before a single time. The method lives in «مصدر المواقيت» below;
                it comes back up here only when there are no timings to show, where it explains the failure. */}
            {!prayers?.timings&&(<p data-testid="prayer-method-line" className="mb-2 text-xs text-slate-600 dark:text-slate-300">{countryTable?countryTableLine:(en?wt("المواقيت محسوبة عبر AlAdhan")+' '+(methodPublished?`with the ${methodPhrase} angles`:`using the ${methodPhrase} method`)+(methodAngles?` (${methodAngles})`:'')+'.':`المواقيت محسوبة عبر AlAdhan ${methodPublished?`بزوايا ${methodPhrase}`:`على طريقة ${methodPhrase}`}${methodAngles?` (${methodAngles})`:''}.`)}{esaTableUrl&&<> </>}{countryTable&&<> </>}</p>)}
            {prayers?.countryAmbiguous&&<p data-testid="prayer-country-ambiguous" className="mb-2 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">{wt("موقعك على حدود بلدين ومش عارفين جدول مين يخصك. اختار بلدك من القايمة فوق والمواقيت هتتبع جدول بلدك.")}</p>}
            {/* Above the polar circle the sun does not reach the angle some days, so the night is divided by a rule
                the person picks. It only ever touches a day the provider could not answer for; a day the rule cannot
                answer either carries the warning below instead of a time, and nothing is notified for it. */}
            <div className="mb-2">
              <details data-testid="prayer-high-latitude" className="rounded-xl border border-softgray bg-paper px-3 py-2 text-xs dark:border-night-line dark:bg-night">
                <summary className="cursor-pointer font-bold text-brand dark:text-mint">{englishUiText("قاعدة خطوط العرض العالية —", lang)}{" "}{highLatitudeRuleById(hlRule).label}</summary>
                <p className="mt-1 text-slate-600 dark:text-slate-300">{wt("في البلاد اللي الشمس فيها مش بتوصل لزاوية الفجر والعشاء (زي شمال أوروبا في الصيف)، الليل بيتقسم بقاعدة منشورة. القاعدة بتتطبق على الأيام اللي المزوّد مش قادر يحسبها بس.")}</p>
                {HIGH_LATITUDE_RULES.map(rule=>(
                  <label key={rule.id} className="mt-2 flex items-start gap-2 rounded-lg px-1 py-1">
                    <input type="radio" name="rfq-high-latitude" className="mt-0.5" checked={hlRule===rule.id} onChange={()=>{saveHighLatitudeRule(rule.id);setHlRule(rule.id)}} />
                    <span className="min-w-0"><b>{rule.label}</b> <span className="text-slate-600 dark:text-slate-300">{rule.note}</span><span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{lang==='en' ? <>Recommended by {rule.source}</> : <>بتوصي بيها {rule.source}</>}</span></span>
                  </label>
                ))}
              </details>
            </div>
            <div className="mb-2">
              <details data-testid="prayer-asr-school" className="rounded-xl border border-softgray bg-paper px-3 py-2 text-xs dark:border-night-line dark:bg-night">
                <summary className="cursor-pointer font-bold text-brand dark:text-mint">{englishUiText("وقت العصر —", lang)}{" "}{wt(asrSchoolById(asrSchool).label)}</summary>
                <p className="mt-1 text-slate-600 dark:text-slate-300">{wt("الافتراضي شافعي زي جدول مصر. لو بتتبع المذهب الحنفي، العصر بيبدأ لما ظل الحاجة يبقى ضعف طولها، وبيتأخر عن الافتراضي.")}</p>
                {ASR_SCHOOLS.map(school=>(
                  <label key={school.id} className="mt-2 flex min-h-11 items-center gap-2 rounded-lg px-1 py-1">
                    <input type="radio" name="rfq-asr-school" checked={asrSchool===school.id} onChange={()=>{saveAsrSchool(school.id);setAsrSchool(school.id)}} />
                    <span className="min-w-0"><b>{wt(school.label)}</b> <span className="text-slate-600 dark:text-slate-300">{wt(school.note)}</span></span>
                  </label>
                ))}
              </details>
            </div>
            {prayers?.timeWarning&&<p data-testid="prayer-time-warning" role="status" className="mb-2 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">{prayers.timeWarning}{" "}{englishUiText("مش هيتعرض وقت ولا هيتبعت تنبيه ولا أذان على اليوم ده.", lang)}</p>}
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <button type="button" data-testid="prayer-method-change" aria-expanded={methodOpen} onClick={()=>setMethodOpen(v=>!v)} className="min-h-11 rounded-lg border border-softgray px-3 text-xs font-bold text-brand dark:border-night-line dark:text-mint">{wt("غيّر الطريقة")}</button>
            </div>
            {methodOpen && (
              <div data-testid="prayer-method-panel" className="mb-2 rounded-xl border border-softgray bg-paper p-2 dark:border-night-line dark:bg-night">
                {methodChoices.map(id => (
                  <label key={id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs">
                    <span className="flex min-w-0 items-center gap-2"><input type="radio" name="rfq-prayer-method" checked={shownMethodId===id} onChange={()=>{setMethodOverride(String(id));ls.set('rafeeq_prayer_method',String(id));setMethodOpen(false)}} />{prayerMethodLabel({id})||wt("طريقة")}</span>
                    <span className="shrink-0 text-slate-500 dark:text-slate-400">{methodScope(id)?.angles||''}</span>
                  </label>
                ))}
                <button type="button" onClick={()=>{setMethodOverride('');ls.set('rafeeq_prayer_method','')}} className="mt-1 text-xs font-bold text-brand underline dark:text-mint">{wt("رجّع الافتراضي")}</button>
              </div>
            )}
            {/* A refusal is the only case that is a warning: it says what we fall back to and how to change it. */}
            {city===''&&prayers&&!prayers.locationIsGps&&locPerm==='denied'&&<div data-testid="prayer-gps-denied" className="mb-2 rounded-xl bg-amber-50 px-3 py-2.5 dark:bg-amber-950/40"><p className="text-start text-xs leading-5 text-amber-800 dark:text-amber-200">{lang==='en' ? <>Location access is off. We’re showing prayer times for {fallbackPlace}{zoneHint}</> : <>صلاحية الموقع مقفولة، فبنعرض مواقيت {fallbackPlace}{zoneHint}</>}{englishUiText(". تقدر تغيّرها في أي وقت.", lang)}</p><button type="button" onClick={grantLocation} className="mt-2 min-h-11 rounded-lg bg-brand px-4 text-xs font-bold text-white">{isNativeApp()?wt("افتح الإعدادات وفعّل الموقع"):wt("اسمح من إعدادات المتصفح")}</button>{!isNativeApp()&&<p className="mt-2 text-start text-xs leading-5 text-amber-700 dark:text-amber-300">{wt("من شريط العنوان فوق: اضغط على علامة القفل واسمح بالموقع، وبعدين اضغط الزرار ده تاني.")}</p>}</div>}
            {/* Before the app has asked there is no permission to report and nothing went wrong: a new user was shown
                «صلاحية الموقع مش متاحة» in an amber box as the first thing on the screen, and the app had never asked.
                The default city is stated plainly, with the one tap that would use the device's place. */}
            {city===''&&prayers&&!prayers.locationIsGps&&locPerm!=='denied'&&locPerm!=='granted'&&<div data-testid="prayer-gps-fallback" className="mb-2 flex flex-wrap items-center gap-2 rounded-xl border border-softgray bg-cream px-3 py-2 dark:border-night-line dark:bg-night"><p className="min-w-0 flex-1 text-start text-xs leading-5 text-slate-600 dark:text-slate-300">{englishUiText("المواقيت على", lang)}{" "}{fallbackPlace}{zoneHint}.</p><button type="button" onClick={useMyLocation} className="min-h-11 shrink-0 rounded-xl border border-brand/40 bg-brand/10 px-4 text-xs font-extrabold text-brand-ink dark:border-mint/30 dark:bg-mint/10 dark:text-mint">{wt("استخدم موقعي")}</button></div>}
            {city!==''&&prayers&&!prayers.locationIsGps&&locPerm!=='granted'&&!gpsPromptOff&&<div data-testid="prayer-switch-to-gps" className="mb-2 rounded-xl border border-softgray bg-cream px-3 py-2.5 dark:border-night-line dark:bg-night"><div className="flex items-start justify-between gap-2"><p className="text-xs leading-5 text-slate-600 dark:text-slate-300">{englishUiText("المواقيت على", lang)}{" "}{prayers.gov||prayerCityLabel(city)||countryCity}{englishUiText(". تحب تخلّيها حسب موقعك؟", lang)}</p><button type="button" aria-label={wt("إغلاق")} onClick={dismissGpsPrompt} className="shrink-0 rounded-full p-1 text-slate-500 dark:text-slate-400"><X size={15}/></button></div><button type="button" onClick={switchToGps} className="mt-2 min-h-9 rounded-lg bg-brand px-4 text-xs font-bold text-white">{isNativeApp()&&locPerm==='denied'?wt("افتح الإعدادات وفعّل الموقع"):wt("حسب موقعي")}</button></div>}
            {notifPerm==='denied'&&<div data-testid="prayer-notif-denied" className="mb-2 rounded-xl bg-amber-50 px-3 py-2.5 dark:bg-amber-950/40"><p className="text-xs leading-5 text-amber-800 dark:text-amber-200">{wt("الإشعارات مقفولة، فتنبيه الأذان ومواقيت الصلاة مش هيوصلك.")}</p><button type="button" onClick={grantNotifications} className="mt-2 min-h-9 rounded-lg bg-brand px-4 text-xs font-bold text-white">{isNativeApp()?wt("افتح الإعدادات وفعّل الإشعارات"):wt("اسمح من إعدادات المتصفح")}</button>{!isNativeApp()&&<p className="mt-2 text-xs leading-5 text-amber-700 dark:text-amber-300">{wt("من شريط العنوان فوق: اضغط على علامة القفل واسمح بالإشعارات، وبعدين اضغط الزرار ده تاني.")}</p>}</div>}
            {gpsEnableError&&<p role="alert" className="mb-2 text-xs text-red-700">{gpsEnableError}</p>}
            {prayerMigrationError&&<p role="alert" className="mb-2 text-xs text-red-700">{wt("تعذر إلغاء تنبيهات الموقع القديمة. ممكن أوقاتها تكون غير صحيحة؛ اقفل إشعارات رفيق من إعدادات الجهاز مؤقتاً وجرّب التحديث تاني.")}</p>}
            {prayerError&&<p className="mb-2 text-xs" role="status">{wt("المواقيت محتاجة نت عشان تتحمّل. وصّل النت وافتح رافِق مرة واحدة وهتتحمّل لوحدها.")} <button type="button" onClick={()=>setPrayerResume(n=>n+1)} className="font-bold text-brand underline">{wt("جرّب تاني")}</button></p>}
            {loadingPrayers && !prayers && <p className="text-sm text-slate-500">{wt("جاري تحديث المواقيت...")}</p>}
            {prayerToday?.timings && (
              <div className="space-y-2">
                {hijriLine && <p data-testid="prayer-hijri-date" className="text-xs text-slate-500 dark:text-slate-400">{hijriLine} · {/^\d{4}-\d{2}-\d{2}$/.test(prayerToday.dateKey||'')?new Date(prayerToday.dateKey+'T12:00:00Z').toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):prayerToday.date}</p>}
                {/* A dash where a time belongs is not information: six cards each holding «—» say the same nothing six
                    times. The grid is not drawn at all; one line says what is true and what to do about it. */}
                {timesUsable ? (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {prayerNames.map(([k, label]) => (
                      <div key={k} className={'flex items-center justify-between rounded-2xl px-3 py-2.5 text-xs ' + (nextPrayer?.dateKey === prayerToday.dateKey && nextPrayer?.key === k ? 'border border-brand/40 bg-mint-wash dark:bg-brand/20' : 'bg-cream dark:bg-night')}>
                        <span className="font-bold">{label}</span>
                        <span className="font-bold text-brand-ink dark:text-mint" dir="ltr">{formatPrayerTime(prayerToday.timings[k],lang)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p role="status" data-testid="prayer-times-unavailable" className="rounded-2xl bg-cream px-3 py-2.5 text-start text-xs font-semibold leading-5 text-slate-600 dark:bg-night dark:text-slate-300">{wt("المواقيت مش متاحة دلوقتي — اسحب للتحديث")}</p>
                )}
                {timesUsable && <ShareCardButton label={wt("شارك المواقيت")} filename="rafeeq-prayer-times.png" title={wt("مواقيت الصلاة")} spec={() => prayerCardSpec({ times: Object.fromEntries(prayerNames.map(([k]) => [k.toLowerCase(), prayerToday.timings[k]])), dateLabel: hijriLine || prayerToday.date || '', place: prayers?.gov || prayerCityLabel(city) || '' })} />}
              </div>
            )}
            <details data-testid="prayer-travel-note" className="mt-3 rounded-xl bg-paper px-3 py-2 text-xs leading-5 text-slate-600 dark:bg-night dark:text-slate-300">
              <summary className="cursor-pointer font-bold text-nile dark:text-white">{wt("الصلاة في السفر")}</summary>
              <p>{lang==='en' ? <>Prayer times are calculated using: {usingFallbackLocation(prayers,country,city)&&wt("{place} · ", {place: (prayers?.gov||prayerCityLabel(city)||wt("موقعك"))})}</> : <>المواقيت دي محسوبة على: {usingFallbackLocation(prayers,country,city)&&wt("{place} · ", {place: (prayers?.gov||prayerCityLabel(city)||wt("موقعك"))})}</>}{prayers?.timezone?(prayers.timezone==='Africa/Cairo'?wt("توقيت مصر (Africa/Cairo)"):prayers.timezone):deviceTimeZone()}. {zoneCountry&&!country?wt("المدينة دي جاية من توقيت الموبايل مش من موقعك. لو مش مكانك، اسمح بصلاحية الموقع أو اختار مدينتك من القايمة فوق."):wt("لو انت مش في مصر، اختار «حسب موقعي» من القايمة فوق واسمح بصلاحية الموقع، والمواقيت هتتظبط على مكانك الحالي حسب طريقة البلد اللي انت فيها.")}</p>
              <a href="https://www.dar-alifta.org/ar/articles/details/4085/" target="_blank" rel="noreferrer" className="font-bold text-brand underline dark:text-mint">{wt("إرشادات دار الإفتاء للصلاة في السفر")}</a>
            </details>
            <details className="mt-3 text-xs text-slate-600 dark:text-slate-300"><summary className="cursor-pointer font-bold">{wt("مصدر المواقيت")}</summary><p className="mt-2">{countryTable
              ? wt("المواقيت دي على جدول {body} المنشور (قُرئ في {date})، وفيه {detail}. {note}", {body: countryTable.bodyPhrase, date: countryTable.readAt, detail: overrideDetail(countryTable), note: countryTable.note || ''}) + ' ' + wt("قارن المواقيت بأذان مسجدك المحلي.")
              : en
                ? `${deviceComputed ? deviceBody : `These times are ${methodBody.charAt(0).toLowerCase() + methodBody.slice(1)}, not published by an official body`}.${esaTableUrl ? wt(" ممكن تفرق دقيقة عن جدول الهيئة.") : ''} ${wt("قارن المواقيت بأذان مسجدك المحلي.")}`
                : `${deviceComputed ? deviceBody : `المواقيت دي ${methodBody}، مش منشورة من جهة رسمية`}.${esaTableUrl ? wt(" ممكن تفرق دقيقة عن جدول الهيئة.") : ''} قارن المواقيت بأذان مسجدك المحلي.`}</p>{esaTableUrl&&<p className="mt-2"></p>}<p className="mt-2" data-testid="prayer-single-method">{asrSchool==='hanafi'?wt("كل المواقيت محسوبة بطريقة واحدة للبلد اللي انت فيه، والعصر على المذهب الحنفي باختيارك (ظل مثليه)."):wt("كل المواقيت الخمسة محسوبة بطريقة واحدة للبلد اللي انت فيه، والعصر مش محسوب بطريقة مختلفة عن الفجر والظهر والمغرب والعشاء.")}</p>{prayerCityNameNote(country)&&<p className="mt-2" data-testid="prayer-city-name-note">{prayerCityNameNote(country)}</p>}</details>
          </div>
          {fasting && (
            <div className="rounded-3xl border border-amber-300/60 bg-amber-50 p-4 text-xs dark:border-amber-700/50 dark:bg-amber-950/30">
              <p className="flex items-center gap-1.5 font-extrabold text-amber-900 dark:text-amber-200"><Moon size={15} />{fasting.title}</p>
              <p className="mt-1 text-amber-800 dark:text-amber-300">{fasting.detail}</p>
            </div>
          )}

          <div>
            <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-1.5 text-xs">
              <button type="button" aria-expanded={prayerTools} aria-controls="worship-prayer-tools" onClick={()=>{haptic(6);setPrayerTools(v=>!v)}} className="flex min-h-11 w-full items-center justify-between gap-2 text-start">
                <span className="flex items-center gap-1.5 font-extrabold text-nile dark:text-white"><BookOpen size={16} aria-hidden="true"/>{wt("منظم ختمة القرآن")}</span>
                <ChevronDown size={15} aria-hidden="true" className={'shrink-0 text-slate-400 transition-transform '+(prayerTools?'rotate-180':'')}/>
              </button>
              {prayerTools && <div id="worship-prayer-tools" className="space-y-1.5 border-t border-softgray pt-3 dark:border-night-line">
              <div className="flex items-center justify-between">
                <select value={khatmahDays} onChange={e=>{const d=Number(e.target.value)||30;setKhatmahDays(d);ls.set('rfq_khatmah_days',d)}} className="rounded-lg border border-line bg-paper px-2 py-0.5 text-xs font-bold dark:border-night-line dark:bg-night">
                  <option value={15}>{wt("ختمة 15 يوماً")}</option>
                  <option value={30}>{wt("ختمة 30 يوماً")}</option>
                  <option value={60}>{wt("ختمة 60 يوماً")}</option>
                </select>
              </div>
              <p className="text-slate-600 dark:text-slate-300">{wt("الورد اليومي:")} <strong className="text-brand">{Math.ceil(604/khatmahDays)}{" "}{englishUiText("صفحة يومياً", lang)}</strong>{" "}{englishUiText("(حوالي", lang)}{" "}{Math.ceil(Math.ceil(604/khatmahDays)/5)}{" "}{englishUiText("صفحات بعد كل صلاة).", lang)}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{englishUiText("تقدمك الحالي: صفحة", lang)}{" "}{lastPage}{" "}{englishUiText("من 604 (", lang)}{Math.round((lastPage/604)*100)}%).</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button type="button" aria-pressed={!!khatmahDone[khatmaDay]} onClick={toggleKhatmahToday} className="rf-tap rounded-xl border border-brand/30 px-3 py-2 text-xs font-extrabold text-brand aria-pressed:bg-brand aria-pressed:text-white dark:text-mint">{khatmahDone[khatmaDay] ? wt("✓ خلّصت ورد النهاردة") : wt("علّم إني خلّصت ورد النهاردة")}</button>
                {khatmahStreak > 0 && <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{khatmahStreak} {khatmahStreak === 1 ? wt("يوم") : wt("أيام")}{" "}{englishUiText("ورا بعض", lang)}</span>}
              </div>
              <label className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">{wt("تذكير يومي اختياري")}
                <span className="relative inline-block min-w-[7rem]">
                  <input type="time" aria-label={wt("وقت التذكير اليومي")} value={khatmahRemind} onChange={e => setKhatmahReminder(e.target.value)} className={"w-full rounded-lg border border-line bg-paper px-2 py-1 dark:border-night-line dark:bg-night" + (khatmahRemind ? "" : " [&::-webkit-datetime-edit]:opacity-0 [&::-webkit-calendar-picker-indicator]:opacity-0 text-transparent")} dir="ltr" />
                  {!khatmahRemind && <span data-testid="khatmah-time-hint" className="pointer-events-none absolute inset-0 grid place-items-center text-xs font-semibold text-slate-500 dark:text-slate-400">{wt("اضغط لتحديد الوقت")}</span>}
                </span>
                {khatmahRemind && <button type="button" onClick={() => setKhatmahReminder('')} className="font-bold text-brand underline dark:text-mint">{wt("إلغاء")}</button>}
              </label>
              {khatmahNote && <p role="status" className="text-xs text-slate-500">{khatmahNote}</p>}
              </div>}
            </div>
          </div>

          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex min-w-0 items-center gap-2">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald/10 text-brand-ink dark:text-mint"><Clock size={18} aria-hidden="true" /></span>
                <h3 className="min-w-0 text-sm font-extrabold text-brand-ink dark:text-mint">{wt("متابعة صلوات اليوم")}</h3>
              </div>
              <span role="status" aria-live="polite" className="rounded-full bg-mint-wash px-2.5 py-0.5 text-xs font-bold text-nile dark:bg-brand/20 dark:text-mint">
                {fardNames.filter(([k]) => !!todayPrayers[k]).length}{" "}{englishUiText("/ 5 فروض", lang)}{" "}</span>
            </div>
            <div className="grid grid-cols-3 gap-1 min-[400px]:grid-cols-5">
              {fardNames.map(([k, label]) => {
                const done = !!todayPrayers[k]
                return (
                  <button key={k} type="button" aria-pressed={done} onClick={(e) => { motion.done(e.currentTarget, { haptic: false }); togglePrayerDone(k) }} className={'flex flex-col items-center gap-1 rounded-2xl border px-0.5 py-2 text-xs font-bold whitespace-nowrap transition-all active:scale-95 ' + (done ? 'border-brand bg-brand text-white' : 'border-softgray bg-cream text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300')}>
                    {done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                    <span>{label}</span>
                  </button>
                )
              })}
            </div>
            <details data-testid="prayer-month-log">
              <summary className="cursor-pointer text-xs font-bold text-slate-500">{wt("سجل الشهر الحالي")}</summary>
              <div className="mt-2 grid grid-cols-7 gap-1 text-center text-xs">
                {Array.from({ length: cal.startWeekday }).map((_, i) => <span key={'e' + i} />)}
                {cal.cells.map(c => (
                  <div key={c.key} title={`${c.key}: ${c.done}/5`} className={'rounded-lg py-1 font-bold ' + (c.done === 5 ? 'bg-brand text-white' : c.done > 0 ? 'bg-mint text-nile dark:bg-brand/35 dark:text-mint' : 'bg-cream text-slate-600 dark:bg-night dark:text-slate-400')}>
                    {c.day}
                  </div>
                ))}
              </div>
            </details>
          </div>
          <QiblaCard coordTag={qiblaTag || prayers?.qiblaCoordTag || prayers?.coordTag || ''} city={city} country={country} lang={lang} />
        </div>
      )}

      {sub === 'adhkar' && (
        <div className="rf-pane-in space-y-3">
          <div className="rounded-3xl bg-white p-3.5 shadow-sm dark:bg-night-2 space-y-2.5">
            <div className="rf-field flex items-center gap-2 rounded-xl border border-softgray bg-cream px-3 py-2 dark:border-night-line dark:bg-night">
              <Search size={15} className="text-slate-400" />
              <input value={dhikrQ} onChange={e => setDhikrQ(e.target.value)} placeholder={wt("ابحث في الأذكار أو الاستخارة أو السفر...")} className="w-full bg-transparent text-xs outline-none" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {orderAdhkarSections(allAdhkarCats, dueAdhkarCat).map(c => {
                const on = !dhikrQ && dhikrCat === c
                return (
                  <button key={c} onClick={() => { haptic(6); setDhikrCat(c); setDhikrQ('') }} aria-current={on ? 'true' : undefined} className={'rounded-full px-3 py-1 text-xs font-bold transition-colors ' + (on ? 'bg-nile text-white dark:bg-brand' : 'bg-cream text-slate-600 dark:bg-night dark:text-slate-300')}>
                    {wt(c)}
                    {c === dueAdhkarCat && <span className={'mr-1 ' + (on ? 'text-mint' : 'text-brand dark:text-mint')}>{wt("· الآن")}</span>}
                  </button>
                )
              })}
            </div>
            <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{wt("مرتّبة على مدار اليوم: الصباح ثم المساء، ثم بعد الصلاة، ثم النوم والاستيقاظ، ثم أذكار المناسبات. واللي وقته الآن في أول الصف.")}</p>
            <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{wt("كل ذكر هنا مصدره معه، ولم يُدرج إلا ما صحّ أو حَسُن.")}</p>
          </div>

          {catCompleted && (
            <div className="rounded-3xl border border-emerald-300 bg-emerald-50/90 p-4 text-center shadow-sm dark:border-emerald-800 dark:bg-emerald-950/40">
              <p className="text-sm font-extrabold text-emerald-800 dark:text-mint">{wt("تقبَّل الله منك")}</p>
              <p className="mt-1 text-xs text-emerald-700 dark:text-mint">{englishUiText("أتممت «", lang)}{dhikrCat}{englishUiText("» اليوم —", lang)}{" "}{dhikrProgress.done}{" "}{englishUiText("من", lang)}{" "}{dhikrProgress.total}{" "}{englishUiText("ذكراً، جعلها الله في ميزان حسناتك وحفظك بحفظه.", lang)}</p>
              <button
                type="button"
                onClick={() => { haptic(6); setDhikrCounts(c => filteredAdhkar.reduce((acc, item) => resetDhikr(acc, item), c)) }}
                className="mt-2 rounded-xl border border-emerald-300 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:text-mint"
              >
                {wt("إعادة الأذكار")}
              </button>
            </div>
          )}

          <p data-testid="adhkar-category" className="px-1 text-xs font-bold text-brand">{dhikrQ ? wt("نتائج البحث في كل التصنيفات") : dhikrCat}</p>
          {!dhikrQ.trim() && <p className="px-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{wt("اضغط على الذكر أو على العدّاد لكل تكرار، و«تم» تخلّص الذكر كله مرة واحدة.")}</p>}

          {filteredAdhkar.map(item => {
            const rem = dhikrRemaining(dhikrCounts, item)
            const done = rem === 0
            return (
              <div key={item.id} className={'rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 ' + (done ? 'opacity-75' : '')}>
                <div className="mb-1.5 flex items-center justify-end gap-2 text-xs text-slate-500">
                  <span>{item.ref}</span>
                </div>
                <button type="button" onClick={() => { if (!done) { haptic(8); setDhikrCounts(c => stepDhikr(c, item)) } }} aria-label={done ? wt("تم") : wt("باقي {rem} من {count} — اضغط للتسبيح", {rem: (rem), count: (item.count)})} className="block w-full text-right">
                  <p className="mb-3 text-sm leading-8">{item.text}</p>
                  {item.note&&<p className="mt-0.5 mb-3 text-xs leading-6 text-slate-600 dark:text-slate-300">{item.note}</p>}
                </button>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button onClick={() => { if (!done) { haptic(8); setDhikrCounts(c => stepDhikr(c, item)) } }} aria-live="polite" className={'rounded-xl px-4 py-1.5 text-xs font-bold text-white transition-all active:scale-95 ' + (done ? 'bg-emerald-600' : 'bg-brand')}>
                      {done ? <span className="inline-flex items-center gap-1"><Check size={13} />{wt("تم")}</span> : wt("التكرار: {rem} من {count}", {rem: (rem), count: (item.count)})}
                    </button>
                    {!done && (
                      <button onClick={() => { haptic(8); setDhikrCounts(c => completeDhikr(c, item)) }} className="rounded-xl border border-brand/30 px-3 py-1.5 text-xs font-bold text-brand dark:text-mint">{wt("تم")}</button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        haptic(8)
                        try {
                          const blob = await generateDhikrCardPng({ cat: item.cat, text: item.text, ref: item.ref, count: item.count })
                          await shareOrDownloadPngBlob(blob, `rafeeq-dhikr-${item.id}.png`, wt("{cat} — تطبيق رفيق", {cat: (item.cat)}))
                        } catch {}
                      }}
                      className="rounded-xl border border-brand/25 bg-mint-wash/70 px-2.5 py-1.5 text-xs font-extrabold text-brand dark:bg-brand/15 dark:text-mint"
                    >
                      <Camera size={14} className="ml-1 inline-block align-[-2px]" aria-hidden="true"/> {wt("بطاقة الذكر (صورة)")}
                    </button>
                  </div>
                  <button onClick={() => setDhikrCounts(c => resetDhikr(c, item))} className="text-slate-400" aria-label={wt("إعادة")}><RotateCcw size={14} /></button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {sub === 'tasbih' && (
        <div className="rf-pane-in space-y-3">
          <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-night-2 flex flex-col items-center gap-3 text-center">
            <div className="flex w-full items-center justify-between">
              <span className="text-xs font-bold text-slate-500">{wt("المسبحة الإلكترونية")}</span>
              <div className="flex items-center gap-1.5">
                <select value={tasbeehTarget} onChange={e => setTasbeehTarget(Number(e.target.value))} className="rounded-xl border border-softgray bg-cream px-2 py-1 text-xs dark:border-night-line dark:bg-night">
                  <option value={33}>{wt("هدف 33")}</option>
                  <option value={100}>{wt("هدف 100")}</option>
                  <option value={1000}>{wt("هدف 1000")}</option>
                </select>
                <button onClick={() => { setTasbeeh(0); ls.set('rfq_tasbeeh_count', 0) }} className="rounded-xl bg-slate-100 p-1.5 text-slate-500 dark:bg-night" aria-label={wt("تصفير")}><RotateCcw size={14} /></button>
              </div>
            </div>
            {(()=>{const pct=Math.max(0,Math.min(100,Math.round(((Number(tasbeeh)||0)/Math.max(1,Number(tasbeehTarget)||33))*100)))
              return <button onClick={bumpTasbeeh} aria-label={wt("المسبحة: {count} من {target}", {count: (tasbeeh), target: (tasbeehTarget)})} className="mt-8 mb-4 grid h-44 w-44 place-items-center rounded-full p-1.5 shadow-lg transition-transform active:scale-95" style={{background:`conic-gradient(rgb(var(--c-brand)) ${pct}%, rgb(var(--c-line)) ${pct}% 100%)`}}>
                <span className="grid h-full w-full place-items-center rounded-full bg-brand text-white">
                  <span>
                    <span className="block text-4xl font-extrabold leading-none tabular-nums">{tasbeeh}</span>
                    <span className="mt-1 block text-xs font-bold text-mint">{pct}{englishUiText("% من", lang)}{" "}{tasbeehTarget}</span>
                    <span className="mt-1 block text-xs font-bold text-mint">{wt("اضغط للتسبيح")}</span>
                  </span>
                </span>
              </button>})()}
            <p className="text-xs text-slate-500">{englishUiText("الهدف الحالي:", lang)}{" "}{tasbeehTarget}{" "}{englishUiText("تسبيحة", lang)}</p>
          </div>
        </div>
      )}

      {sub === 'radio' && <SurahPlayer lang={lang}/>}
      {sub === 'radio' && (
        <div className="rf-pane-in rounded-3xl bg-white p-5 shadow-sm dark:bg-night-2 space-y-4 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-mint-wash text-brand dark:bg-brand/20">
            <Radio size={28} className={radioOn ? 'animate-pulse' : ''} />
          </div>
          <div>
            <h3 className="text-base font-extrabold">{wt("إذاعة القرآن الكريم من القاهرة")}</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{wt("بث صوتي مباشر.")}</p>
          </div>
          <button type="button" onClick={() => toggleRadio(null)} className={'inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold text-white transition-all active:scale-95 ' + (radioOn ? 'bg-amber-600' : 'bg-brand')}>
            {radioLoading ? (en?'Starting… may take a moment · tap to cancel':wt("جاري التشغيل… قد ياخد لحظات · اضغط للإلغاء")) : radioOn ? <><Volume2 size={18} aria-hidden="true" />{en?'Pause radio':wt("إيقاف مؤقت")}</> : <><VolumeX size={18} aria-hidden="true" />{en?'Play live radio':wt("تشغيل البث المباشر")}</>}
          </button>
          <button type="button" disabled={radioLoading} onClick={() => { const next = radioIdx + 1; setRadioIdx(next); toggleRadio(next) }} className="rounded-2xl bg-paper px-4 py-2 text-xs font-bold text-nile dark:bg-night dark:text-mint">{en ? 'Switch Server' : wt("تبديل السيرفر")}</button>
          {radioErr && !radioLoading && <p role="status" data-testid="radio-status" className="text-xs font-semibold text-rose-600">{radioErr}</p>}
        </div>
      )}
    </div>}
  </>
}


function SurahPlayer({lang='ar'}){ const en=lang==='en';
  const [rec,setRec]=useState(()=>ls.get('rafeeq_listen_reciter')||RECITERS[0].id)
  const [sura,setSura]=useState(()=>Number(ls.get('rafeeq_listen_surah'))||1)
  const [err,setErr]=useState('')
  // The playing state is the shared player's, not this screen's: a recitation started here keeps playing
  // after leaving the screen, and one started in the mushaf shows as playing when the person comes back.
  const [on,setOn]=useState(()=>{const st=playerState();return !!st.playing&&st.source==='listen'})
  // إيقاف used to throw the audio away, so the next press rebuilt the surah from its first file and the
  // isti'adha and basmala played a second time. Pausing keeps the position and the same button picks it up.
  const [paused,setPaused]=useState(()=>{const st=playerState();return !!st.paused&&st.source==='listen'})
  const [listenOpen,setListenOpen]=useState(false)
  useEffect(()=>subscribePlayer(st=>{setOn(!!st.playing&&st.source==='listen');setPaused(!!st.paused&&st.source==='listen')}),[])
  const goRef=useRef(null)
  const urlsFor=(r,n)=>surahAudioUrls(r,n)
  const go=async (n,r=rec)=>{
    window.dispatchEvent(new Event('rfq_stop_radio'))
    const nm=(SURAHS.find(x=>x[0]===n)||[n,wt("سورة")])[1]
    const art=(RECITERS.find(x=>x.id===r)||{}).name||wt("تطبيق رفيق")
    setErr('');setSura(n);ls.set('rafeeq_listen_surah',String(n));ls.set('rafeeq_listen_reciter',r)
    const ok=await playRecitation({
      url:urlsFor(r,n)[0],
      alternatives:urlsFor(r,n).slice(1),
      title:'سورة '+nm,
      artist:art,
      source:'listen',
      meta:{surah:n,reciter:r},
      // The surahs from this one on, wrapping at the end: the service advances through them with the screen off.
      queue:surahQueue(n,r),
      onEnded:()=>{const cur=Number(n)||1;goRef.current?.(cur<114?cur+1:1,r)},
      onTrack:({index})=>{ if(index<=0)return; const k=((n-1+index)%114)+1; setSura(k); ls.set('rafeeq_listen_surah',String(k)) }
    })
    if(!ok){
      // Same switch as the reader: the same reciter's ayah set, from the first ayah, and the screen says so.
      const byAyahs=await playSurahByAyahs({surahNum:n,reciterId:r,artist:art,source:'listen',onEnded:()=>{const cur=Number(n)||1;goRef.current?.(cur<114?cur+1:1,r)}})
      setErr(byAyahs?wt("مصدر السورة كاملة ما استجابش، فبنكملها آية آية بنفس القارئ."):wt("تعذر تشغيل التلاوة. تأكد من الإنترنت وجرّب مرة تانية."))
    }
  }
  goRef.current=go
  const stop=()=>stopRecitation()
  const btn=listenButtonState({playing:on,paused})
  const press=()=>{ if(btn.action==='pause')pauseRecitation(); else if(btn.action==='resume')resumeRecitation(); else go(sura) }
  // Listening is a thing you come to, not the first thing the Quran tab should offer: the reader opens the screen to
  // read. The block folds behind its own name, and it opens itself whenever a recitation is running, so a person who
  // is listening never has to open it to find pause.
  const listenExpanded=listenOpen||on||paused
  return <div className="mb-3 rounded-3xl bg-white p-5 shadow-sm dark:bg-night-2">
    <button type="button" onClick={()=>setListenOpen(v=>!v)} aria-expanded={listenExpanded} className="flex min-h-11 w-full items-center justify-between gap-2 text-start">
      <span className="text-base font-extrabold">{en ? 'Listen to Quran Recitations' : wt("استماع للقرآن بدون فتح المصحف")}</span>
      <ChevronDown size={18} className={'shrink-0 text-slate-400'+(listenExpanded?' rotate-180':'')} aria-hidden="true"/>
    </button>
    {listenExpanded&&<div className="mt-3 space-y-3 text-center">
    <p className="text-xs text-slate-500 dark:text-slate-400">{wt("اختر القارئ والسورة، وتنتقل للسورة التالية تلقائياً.")}</p>
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <select value={rec} onChange={e=>{setRec(e.target.value);if(on)go(sura,e.target.value);else{if(paused)stop();ls.set('rafeeq_listen_reciter',e.target.value)}}} className="rounded-xl border border-softgray bg-paper px-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night">
        {RECITERS.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
      <select value={sura} onChange={e=>{const n=Number(e.target.value);if(on)go(n);else{if(paused)stop();setSura(n);ls.set('rafeeq_listen_surah',String(n))}}} className="rounded-xl border border-softgray bg-paper px-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night">
        {SURAHS.map(x=><option key={x[0]} value={x[0]}>{x[0]}. {x[1]}</option>)}
      </select>
    </div>
    <div className="flex items-center justify-center gap-2">
      <button type="button" onClick={()=>go(sura>1?sura-1:114)} className="rounded-xl bg-paper px-3 py-2 text-xs font-bold dark:bg-night">{en ? 'Prev' : wt("السابقة")}</button>
      <button type="button" onClick={press} className="rounded-2xl bg-brand px-6 py-2.5 text-sm font-bold text-white">{en?btn.labelEn:btn.label}</button>
      <button type="button" onClick={()=>go(sura<114?sura+1:1)} className="rounded-xl bg-paper px-3 py-2 text-xs font-bold dark:bg-night">{en ? 'Next' : wt("التالية")}</button>
    </div>
    {err&&<p className="text-xs font-semibold text-rose-600">{err}</p>}
    </div>}
  </div>
}

