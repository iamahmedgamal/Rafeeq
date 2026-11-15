import { useEffect, useRef, useState } from 'react'
import { BookOpen, Bookmark, Check, Clock, Download, Trash2, Volume2, VolumeX, RotateCcw, Search, ChevronRight, ChevronLeft, Play, Pause, ArrowRight, Compass, Radio, Sparkles, CheckCircle2, Circle } from 'lucide-react'
import { ADHKAR, ADHKAR_CATS, RECITERS, SURAHS, WORSHIP_META } from '../data/worship'
import {
  clearMushafCache,
  countCachedMushafPages,
  downloadMushafRange,
  fetchAndCacheMushafPage,
  firstSurahInSvg,
  JUZ_START_PAGES,
  juzForPage,
  surahForPage
} from '../utils/mushafCache'
import { calcQiblaAngle, formatDateKey, getFastingReminder, getMonthPrayerCalendar, getNextPrayer } from '../utils/worshipHelpers'
import { scheduleWorshipNotifications } from '../utils/notificationPrefs'
import { haptic } from '../utils/haptics'

const ls = {
  get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
}

export default function Worship({ remoteCfg = {} }) {
  const [sub, setSub] = useState('quran')
  const [lastPage, setLastPage] = useState(() => ls.get('rafeeq_last_mushaf_page') || 1)
  const [lastSurah, setLastSurah] = useState(() => ls.get('rafeeq_last_mushaf_surah') || { num: 1, name: 'الفاتحة' })
  const [bookmarks, setBookmarks] = useState(() => ls.get('rafeeq_mushaf_bookmarks') || [])
  const [readingOpen, setReadingOpen] = useState(false)
  const [page, setPage] = useState(() => ls.get('rafeeq_last_mushaf_page') || 1)
  const [pageMeta, setPageMeta] = useState(null)
  const [topSurah, setTopSurah] = useState(0)
  const [blobUrl, setBlobUrl] = useState(null)
  const [svgFailed, setSvgFailed] = useState(false)
  const [loadingPage, setLoadingPage] = useState(false)
  const [pageRetry, setPageRetry] = useState(0)
  const [searchQ, setSearchQ] = useState('')
  const [jumpInput, setJumpInput] = useState('')
  const [juzPick, setJuzPick] = useState(1)
  const [showTools, setShowTools] = useState(false)

  const [cachedCount, setCachedCount] = useState(0)
  const [dlState, setDlState] = useState({ busy: false, done: 0, total: 0, failed: 0 })
  const dlAbortRef = useRef(null)

  const [reciter, setReciter] = useState(() => ls.get('rafeeq_reciter') || RECITERS[0].id)
  const [playingAudio, setPlayingAudio] = useState(false)
  const quranAudioRef = useRef(null)

  const [city, setCity] = useState(() => ls.get('rafeeq_prayer_city') || 'Cairo')
  const [prayers, setPrayers] = useState(() => ls.get('rafeeq_prayer_times') || null)
  const [loadingPrayers, setLoadingPrayers] = useState(false)
  const [prayerLog, setPrayerLog] = useState(() => ls.get('rfq_prayer_log') || {})

  // Qibla compass state
  const [qibla, setQibla] = useState(() => calcQiblaAngle(30.0444, 31.2357))
  const [heading, setHeading] = useState(null)
  const smoothHeadingRef = useRef(null)
  const touchXRef = useRef(null)

  // Adhkar & Tasbeeh state
  const [dhikrCat, setDhikrCat] = useState(ADHKAR_CATS[0])
  const [dhikrQ, setDhikrQ] = useState('')
  const [dhikrCounts, setDhikrCounts] = useState({})
  const [tasbeeh, setTasbeeh] = useState(() => ls.get('rfq_tasbeeh_count') || 0)
  const [tasbeehTarget, setTasbeehTarget] = useState(33)

  // Radio state
  const [radioOn, setRadioOn] = useState(false)
  const [radioErr, setRadioErr] = useState('')
  const [radioLoading, setRadioLoading] = useState(false)
  const radioRef = useRef(null)

  useEffect(() => { countCachedMushafPages().then(setCachedCount) }, [dlState.busy])

  useEffect(() => {
    if (!readingOpen) return
    history.pushState({ mushafReader: true }, '')
    const onPop = () => setReadingOpen(false)
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [readingOpen])

  useEffect(() => {
    if (!readingOpen) return
    const pNum = Math.min(604, Math.max(1, Number(page) || 1))
    ls.set('rafeeq_last_mushaf_page', pNum)
    setLastPage(pNum)
    setSvgFailed(false)
    setTopSurah(0)
    setLoadingPage(true)

    let activeUrl = null
    const ctrl = new AbortController()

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
          setBlobUrl(null)
          setSvgFailed(true)
        }
      })
      .finally(() => { if (!ctrl.signal.aborted) setLoadingPage(false) })

    const cacheKey = `rafeeq_mushaf_p_${pNum}`
    const cachedMeta = ls.get(cacheKey)
    if (cachedMeta) {
      setPageMeta(cachedMeta)
      if (cachedMeta.surahNum) {
        const sObj = { num: cachedMeta.surahNum, name: cachedMeta.surahName }
        setLastSurah(sObj); ls.set('rafeeq_last_mushaf_surah', sObj)
      }
    } else {
      fetch(`${WORSHIP_META.quranApi}/page/${pNum}/${WORSHIP_META.quranEdition}`, { signal: ctrl.signal })
        .then(r => r.json())
        .then(j => {
          if (j?.code === 200 && j?.data?.ayahs?.length) {
            const ayahs = j.data.ayahs, first = ayahs[0]
            const clean = {
              page: pNum,
              juz: first?.juz || 1,
              surahNum: first?.surah?.number || 1,
              surahName: first?.surah?.name || '',
              ayahs: ayahs.map(a => ({ n: a.numberInSurah, t: a.text, surah: a.surah?.name || '' }))
            }
            ls.set(cacheKey, clean)
            setPageMeta(clean)
            const sObj = { num: clean.surahNum, name: clean.surahName }
            setLastSurah(sObj); ls.set('rafeeq_last_mushaf_surah', sObj)
          }
        })
        .catch(() => {})
    }

    return () => {
      ctrl.abort()
      if (activeUrl) URL.revokeObjectURL(activeUrl)
    }
  }, [page, readingOpen, pageRetry])

  const openPageFullScreen = pNum => { setPage(pNum); setReadingOpen(true) }

  const toggleBookmark = pNum => {
    const exists = bookmarks.includes(pNum)
    const next = exists ? bookmarks.filter(x => x !== pNum) : [...bookmarks, pNum].sort((a, b) => a - b)
    setBookmarks(next)
    ls.set('rafeeq_mushaf_bookmarks', next)
  }

  const startDownload = async (from, to) => {
    if (dlState.busy) return
    const ctrl = new AbortController()
    dlAbortRef.current = ctrl
    setDlState({ busy: true, done: 0, total: to - from + 1, failed: 0 })
    const res = await downloadMushafRange(from, to, p => setDlState({ busy: true, ...p }), ctrl.signal)
    setDlState({ busy: false, ...res })
    countCachedMushafPages().then(setCachedCount)
  }

  const toggleSurahAudio = () => {
    const sNum = pageMeta?.surahNum || lastSurah?.num || 1
    if (playingAudio) { quranAudioRef.current?.pause(); setPlayingAudio(false); return }
    if (quranAudioRef.current) {
      quranAudioRef.current.src = `${WORSHIP_META.audioCdn}/${reciter}/${sNum}.mp3`
      quranAudioRef.current.play().then(() => {
        setPlayingAudio(true)
        if ('mediaSession' in navigator) {
          try {
            navigator.mediaSession.metadata = new MediaMetadata({
              title: pageMeta?.surahName || lastSurah?.name || 'تلاوة القرآن الكريم',
              artist: RECITERS.find(r => r.id === reciter)?.name || 'رفيق',
              artwork: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }]
            })
            navigator.mediaSession.setActionHandler('play', () => quranAudioRef.current?.play().then(() => setPlayingAudio(true)).catch(() => {}))
            navigator.mediaSession.setActionHandler('pause', () => { quranAudioRef.current?.pause(); setPlayingAudio(false) })
          } catch {}
        }
      }).catch(() => setPlayingAudio(false))
    }
  }

  useEffect(() => {
    if (sub !== 'prayers') return
    setLoadingPrayers(true)
    ls.set('rafeeq_prayer_city', city)
    fetch(`${WORSHIP_META.prayerApi}?city=${encodeURIComponent(city)}&country=Egypt&method=5`)
      .then(r => r.json())
      .then(j => {
        if (j?.code === 200 && j?.data?.timings) {
          const t = j.data.timings
          const payload = {
            date: j.data.date?.readable || '',
            hijri: j.data.date?.hijri?.date || '',
            timings: { Fajr: t.Fajr, Sunrise: t.Sunrise, Dhuhr: t.Dhuhr, Asr: t.Asr, Maghrib: t.Maghrib, Isha: t.Isha }
          }
          setPrayers(payload)
          ls.set('rafeeq_prayer_times', payload)
          scheduleWorshipNotifications(payload.timings).catch(() => {})
        }
      })
      .catch(() => {})
      .finally(() => setLoadingPrayers(false))
  }, [sub, city])

  // Qibla sensor & geolocation when in prayers tab
  useEffect(() => {
    if (sub !== 'prayers') return
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        pos => setQibla(calcQiblaAngle(pos.coords.latitude, pos.coords.longitude)),
        () => {},
        { timeout: 5000 }
      )
    }
    const onOrient = e => {
      const raw = typeof e.webkitCompassHeading === 'number'
        ? e.webkitCompassHeading
        : (typeof e.alpha === 'number' ? (360 - e.alpha) % 360 : null)
      if (raw === null || Number.isNaN(raw)) return
      if (smoothHeadingRef.current === null) {
        smoothHeadingRef.current = raw
      } else {
        const diff = ((raw - smoothHeadingRef.current + 540) % 360) - 180
        smoothHeadingRef.current = (smoothHeadingRef.current + diff * 0.18 + 360) % 360
      }
      setHeading(Math.round(smoothHeadingRef.current))
    }
    window.addEventListener('deviceorientationabsolute', onOrient, true)
    window.addEventListener('deviceorientation', onOrient, true)
    return () => {
      window.removeEventListener('deviceorientationabsolute', onOrient, true)
      window.removeEventListener('deviceorientation', onOrient, true)
    }
  }, [sub])

  const radioUrlsRef = useRef(null)
  const loadRadioUrls = async () => {
    if (radioUrlsRef.current) return radioUrlsRef.current
    const list = [remoteCfg?.radioStreamOverride, WORSHIP_META.radioStream, ...WORSHIP_META.radioFallbacks].filter(Boolean)
    try {
      const ctrl = new AbortController()
      const t = setTimeout(() => ctrl.abort(), 4000)
      const j = await fetch(WORSHIP_META.radioApi, { signal: ctrl.signal }).then(r => r.json())
      clearTimeout(t)
      const hit = (j?.radios || []).find(x => /القاهرة/.test(x?.name || '') && /^https:/.test(x?.url || ''))
      if (hit && !list.includes(hit.url)) list.splice(1, 0, hit.url)
    } catch {}
    radioUrlsRef.current = list
    return list
  }

  const toggleRadio = async () => {
    const a = radioRef.current
    if (!a) return
    setRadioErr('')
    haptic(10)
    if (radioOn) { a.pause(); a.removeAttribute('src'); a.load(); setRadioOn(false); return }
    setRadioLoading(true)
    const urls = await loadRadioUrls()
    for (const u of urls) {
      try {
        a.src = u
        await Promise.race([a.play(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 9000))])
        setRadioOn(true)
        setRadioLoading(false)
        if ('mediaSession' in navigator) {
          try {
            navigator.mediaSession.metadata = new MediaMetadata({
              title: 'إذاعة القرآن الكريم — القاهرة',
              artist: 'بث مباشر · تطبيق رفيق',
              artwork: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }]
            })
            navigator.mediaSession.setActionHandler('play', () => radioRef.current?.play().then(() => setRadioOn(true)).catch(() => {}))
            navigator.mediaSession.setActionHandler('pause', () => { radioRef.current?.pause(); setRadioOn(false) })
          } catch {}
        }
        return
      } catch {}
    }
    setRadioLoading(false)
    setRadioOn(false)
    setRadioErr('تعذر تشغيل البث حالياً — تأكد من الاتصال بالإنترنت وجرّب بعد شوية.')
  }

  const now = new Date()
  const cal = getMonthPrayerCalendar(prayerLog, now.getFullYear(), now.getMonth())
  const fasting = getFastingReminder(prayers?.hijri, now)
  const nextPrayer = getNextPrayer(prayers?.timings, now)

  const filteredSurahs = SURAHS.filter(s => !searchQ || s[1].includes(searchQ.trim()))
  const prayerNames = [['Fajr', 'الفجر'], ['Sunrise', 'الشروق'], ['Dhuhr', 'الظهر'], ['Asr', 'العصر'], ['Maghrib', 'المغرب'], ['Isha', 'العشاء']]
  const fardNames = [['Fajr', 'الفجر'], ['Dhuhr', 'الظهر'], ['Asr', 'العصر'], ['Maghrib', 'المغرب'], ['Isha', 'العشاء']]
  const isBookmarked = bookmarks.includes(page)
  const curSurahNum = topSurah || pageMeta?.surahNum || surahForPage(page)
  const curSurahName = (SURAHS.find(x => x[0] === curSurahNum) || [])[1] || pageMeta?.surahName || 'المصحف الشريف'
  const curJuz = juzForPage(page)

  const filteredAdhkar = ADHKAR.filter(a => {
    if (dhikrQ.trim()) return a.text.includes(dhikrQ.trim()) || (a.ref || '').includes(dhikrQ.trim()) || a.cat.includes(dhikrQ.trim())
    return a.cat === dhikrCat
  })

  const bumpTasbeeh = () => {
    haptic(10)
    const next = tasbeeh + 1
    setTasbeeh(next)
    ls.set('rfq_tasbeeh_count', next)
  }

  if (readingOpen) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[#FBF6E9] text-[#1A1A1A]" dir="rtl">
        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 border-b border-amber-200/70 bg-white/90 px-3 py-2 text-xs font-bold">
          <button onClick={() => setReadingOpen(false)} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-slate-700">
            <ArrowRight size={15} />رجوع
          </button>
          <div className="text-center">
            <span className="block text-sm font-extrabold text-[#123F46]">{curSurahName}</span>
            <span className="mt-0.5 block text-[10px] font-medium text-slate-500">الجزء {curJuz} · صفحة {page}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => toggleBookmark(page)} aria-label="علامة مرجعية" className={'rounded-lg border p-1.5 ' + (isBookmarked ? 'border-[#B18A43] bg-[#B18A43]/15 text-[#B18A43]' : 'border-amber-200 bg-white text-slate-500')}>
              <Bookmark size={14} fill={isBookmarked ? 'currentColor' : 'none'} />
            </button>
            <span className="rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 tabular-nums">{page} / 604</span>
          </div>
        </div>

        <div
          onTouchStart={e => { touchXRef.current = e.touches?.[0]?.clientX ?? null }}
          onTouchEnd={e => {
            if (touchXRef.current === null) return
            const dx = (e.changedTouches?.[0]?.clientX ?? touchXRef.current) - touchXRef.current
            touchXRef.current = null
            if (dx > 50) setPage(p => Math.min(604, p + 1))
            else if (dx < -50) setPage(p => Math.max(1, p - 1))
          }}
          className="flex min-h-[65vh] flex-1 items-center justify-center overflow-y-auto bg-[#FFFDF7] px-2 py-2 select-none touch-pan-y"
        >
          {loadingPage ? (
            <p className="text-sm text-slate-500">جاري تحميل الصفحة...</p>
          ) : !svgFailed && blobUrl ? (
            <img src={blobUrl} onError={() => setSvgFailed(true)} alt={`صفحة ${page} من مصحف المدينة`} draggable={false} className="max-h-[78vh] w-full max-w-2xl object-contain" />
          ) : pageMeta?.ayahs?.length ? (
            <div className="mx-auto max-w-xl rounded-2xl border-4 border-double border-[#B18A43]/60 bg-[#FFFDF7] p-5 text-right leading-10 shadow-sm" style={{ fontFamily: "'Amiri', serif" }}>
              <div className="mb-3 flex items-center justify-between rounded-xl border border-[#B18A43]/40 bg-[#FBF6E9] px-3 py-1.5 text-xs font-bold text-[#123F46]">
                <span>{curSurahName}</span>
                <span>الجزء {curJuz}</span>
              </div>
              <p className="text-lg text-[#1A1A1A]">
                {pageMeta.ayahs.map((a, i) => (
                  <span key={i}>{a.t} <span className="mx-1 inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#B18A43]/50 text-[10px] font-bold text-[#168B78]">{a.n}</span> </span>
                ))}
              </p>
              <div className="mt-3 text-center"><span className="rounded-full border border-[#B18A43]/40 bg-[#FBF6E9] px-4 py-0.5 text-xs font-bold text-[#123F46]">{page}</span></div>
            </div>
          ) : (
            <div className="max-w-sm rounded-2xl border border-amber-200 bg-white/80 p-5 text-center">
              <BookOpen size={25} className="mx-auto text-[#B18A43]" />
              <p className="mt-2 text-sm font-bold text-[#123F46]">تعذر تحميل الصفحة بدون إنترنت</p>
              <p className="mt-1 text-xs leading-6 text-slate-500">تأكد من الاتصال بالإنترنت أو نزّل الصفحات من قائمة المصحف.</p>
              <button onClick={() => { setSvgFailed(false); setPageRetry(v => v + 1) }} className="mt-3 rounded-xl bg-[#168B78] px-4 py-2 text-xs font-bold text-white">إعادة المحاولة</button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/70 bg-white/80 px-3 py-2 text-xs">
          <button disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))} className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-bold shadow-sm disabled:opacity-40">
            <ChevronRight size={14} />السابقة
          </button>
          <div className="flex items-center gap-2">
            <button onClick={toggleSurahAudio} className="inline-flex items-center gap-1 rounded-xl bg-[#168B78] px-3 py-1.5 font-bold text-white">
              {playingAudio ? <Pause size={13} /> : <Play size={13} />}
              {playingAudio ? 'إيقاف' : 'استماع'}
            </button>
            <span className="font-bold text-slate-600">{page} / 604</span>
          </div>
          <button disabled={page >= 604} onClick={() => setPage(p => Math.min(604, p + 1))} className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-bold shadow-sm disabled:opacity-40">
            التالية<ChevronLeft size={14} />
          </button>
        </div>
        <audio ref={quranAudioRef} onEnded={() => setPlayingAudio(false)} />
      </div>
    )
  }


  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-white p-3 shadow-sm dark:bg-[#103238]">
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {[['quran', 'المصحف'], ['prayers', 'الصلاة والقبلة'], ['adhkar', 'الأذكار والمسبحة'], ['radio', 'إذاعة القرآن']].map(([k, l]) => (
            <button key={k} onClick={() => { haptic(6); setSub(k) }} className={'rounded-2xl px-3 py-2.5 text-xs font-bold transition-all ' + (sub === k ? 'bg-[#168B78] text-white shadow-sm' : 'bg-[#F7F8F4] text-slate-700 dark:bg-[#0B2529] dark:text-slate-200')}>
              {l}
            </button>
          ))}
        </div>
        <audio ref={radioRef} preload="none" onError={() => {}} />
      </div>

      {sub === 'quran' && (
        <div className="space-y-3">
          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500">استكمال القراءة</p>
                <p className="text-sm font-bold">{lastSurah?.name || 'الفاتحة'} · صفحة {lastPage}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowTools(v => !v)} className="rounded-2xl border border-softgray bg-cream px-3 py-2 text-xs font-bold text-ink dark:border-[#1E4D54] dark:bg-[#0B2529] dark:text-softgray">{showTools ? 'إخفاء الإعدادات' : 'إعدادات والتحميل'}</button>
                <button onClick={() => openPageFullScreen(lastPage)} className="rounded-2xl bg-[#168B78] px-4 py-2 text-xs font-bold text-white">متابعة القراءة</button>
              </div>
            </div>
            {showTools && <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-softgray pt-3 dark:border-[#1E4D54]">
              <select value={reciter} onChange={e => { setReciter(e.target.value); ls.set('rafeeq_reciter', e.target.value) }} className="flex-1 rounded-xl border border-slate-200 bg-cream px-2.5 py-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]">
                {RECITERS.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <input value={jumpInput} onChange={e => setJumpInput(e.target.value)} type="number" min="1" max="604" placeholder="صفحة 1-604" className="w-24 rounded-xl border border-slate-200 bg-cream px-2.5 py-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]" />
              <button onClick={() => { const n = Number(jumpInput); if (n >= 1 && n <= 604) { setJumpInput(''); openPageFullScreen(n) } }} className="rounded-xl bg-navy px-3 py-2 text-xs font-bold text-white">فتح</button>
            </div>}
          </div>

          {showTools && <div className="rounded-3xl border border-softgray bg-white p-4 shadow-sm dark:border-[#1E4D54] dark:bg-[#103238]">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold">التحميل للقراءة بدون إنترنت</span>
              <span className="text-[11px] font-bold text-emerald">{cachedCount} / 604 صفحة محفوظة</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select value={juzPick} onChange={e => setJuzPick(Number(e.target.value))} className="rounded-xl border border-softgray bg-cream px-2.5 py-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]">
                {JUZ_START_PAGES.map((_, idx) => <option key={idx + 1} value={idx + 1}>الجزء {idx + 1}</option>)}
              </select>
              <button
                disabled={dlState.busy}
                onClick={() => {
                  const start = JUZ_START_PAGES[juzPick - 1]
                  const end = juzPick < 30 ? JUZ_START_PAGES[juzPick] - 1 : 604
                  startDownload(start, end)
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-[#168B78] px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                <Download size={13} /> تحميل الجزء
              </button>
              <button disabled={dlState.busy} onClick={() => startDownload(1, 604)} className="rounded-xl bg-navy px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
                تحميل المصحف كاملاً
              </button>
              {dlState.busy && (
                <button onClick={() => dlAbortRef.current?.abort()} className="rounded-xl bg-coral px-3 py-2 text-xs font-bold text-white">إيقاف</button>
              )}
              {cachedCount > 0 && !dlState.busy && (
                <button onClick={() => clearMushafCache().then(() => setCachedCount(0))} className="rounded-xl bg-softgray p-2 text-slate-600 dark:bg-[#1E4D54] dark:text-softgray" aria-label="مسح الكاش"><Trash2 size={14} /></button>
              )}
            </div>
            {dlState.total > 0 && (
              <div className="mt-2.5 space-y-1">
                <div className="h-2 overflow-hidden rounded-full bg-softgray dark:bg-[#0B2529]">
                  <div className="h-full bg-[#168B78] transition-all" style={{ width: `${Math.round((dlState.done / dlState.total) * 100)}%` }} />
                </div>
                <p className="text-[11px] text-slate-500">تم تحميل {dlState.done} من {dlState.total} صفحة {dlState.failed ? `(تعذر ${dlState.failed})` : ''}</p>
              </div>
            )}
          </div>}

          {!!bookmarks.length && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-white p-3 shadow-sm dark:bg-[#103238]">
              <span className="text-xs font-bold text-gold">علامات مرجعية:</span>
              {bookmarks.map(p => (
                <button key={p} onClick={() => openPageFullScreen(p)} className="rounded-lg bg-gold/15 px-2.5 py-1 text-xs font-bold text-gold">صفحة {p}</button>
              ))}
            </div>
          )}

          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-3">
            <h3 className="text-xs font-extrabold text-[#123F46] dark:text-white">انتقال سريع للسورة أو الصفحة</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select onChange={e => { const p = Number(e.target.value); if (p) openPageFullScreen(p) }} defaultValue="" className="rounded-2xl border border-softgray bg-cream px-3 py-2.5 text-xs font-bold dark:border-[#1E4D54] dark:bg-[#0B2529]">
                <option value="" disabled>اختر السورة للفتح مباشرة...</option>
                {SURAHS.map(s => <option key={s[0]} value={s[2]}>{s[0]}. {s[1]} (ص {s[2]})</option>)}
              </select>
              <select onChange={e => { const j = Number(e.target.value); if (j) openPageFullScreen(JUZ_START_PAGES[j - 1]) }} defaultValue="" className="rounded-2xl border border-softgray bg-cream px-3 py-2.5 text-xs font-bold dark:border-[#1E4D54] dark:bg-[#0B2529]">
                <option value="" disabled>اختر الجزء (1 – 30)...</option>
                {JUZ_START_PAGES.map((p, idx) => <option key={idx} value={idx + 1}>الجزء {idx + 1} (ص {p})</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-softgray bg-cream px-3 py-2 dark:border-[#1E4D54] dark:bg-[#0B2529]">
              <Search size={15} className="text-slate-400" />
              <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="أو ابحث باسم السورة..." className="w-full bg-transparent text-xs outline-none" />
            </div>
            {searchQ.trim() && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {filteredSurahs.map(s => (
                  <button key={s[0]} onClick={() => openPageFullScreen(s[2])} className="flex items-center justify-between rounded-2xl border border-softgray bg-cream px-3 py-2.5 text-right text-xs font-bold hover:border-emerald/40 dark:border-[#1E4D54] dark:bg-[#0B2529]">
                    <span>{s[0]}. {s[1]}</span>
                    <span className="text-[10px] text-slate-500">ص {s[2]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {sub === 'prayers' && (
        <div className="space-y-3">
          {fasting && (
            <div className="rounded-3xl border border-amber-300/60 bg-amber-50 p-4 text-xs dark:border-amber-700/50 dark:bg-amber-950/30">
              <p className="flex items-center gap-1.5 font-extrabold text-amber-900 dark:text-amber-200"><Sparkles size={15} />{fasting.title}</p>
              <p className="mt-1 text-amber-800 dark:text-amber-300">{fasting.detail}</p>
            </div>
          )}

          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 font-bold"><Clock size={18} className="text-emerald" />مواقيت الصلاة</h3>
                {nextPrayer && <p className="mt-0.5 text-[11px] font-bold text-[#168B78]">الصلاة القادمة: {nextPrayer.label} ({nextPrayer.time})</p>}
              </div>
              <select value={city} onChange={e => setCity(e.target.value)} className="rounded-xl border border-softgray bg-cream px-2.5 py-1.5 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]">
                {[['Cairo', 'القاهرة'], ['Giza', 'الجيزة'], ['Alexandria', 'الإسكندرية'], ['Mansoura', 'المنصورة'], ['Aswan', 'أسوان']].map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            {loadingPrayers && !prayers && <p className="text-sm text-slate-500">جاري تحديث المواقيت...</p>}
            {prayers && (
              <div className="space-y-2">
                {prayers.hijri && <p className="text-xs text-slate-500 dark:text-slate-400">{prayers.hijri} · {prayers.date}</p>}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {prayerNames.map(([k, label]) => (
                    <div key={k} className={'flex items-center justify-between rounded-2xl px-3 py-2.5 text-xs ' + (nextPrayer?.key === k ? 'border border-[#168B78]/40 bg-[#E5F2EE] dark:bg-[#168B78]/20' : 'bg-cream dark:bg-[#0B2529]')}>
                      <span className="font-bold">{label}</span>
                      <span className="font-bold text-[#168B78] dark:text-emerald" dir="ltr">{prayers.timings[k]}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">متابعة صلوات اليوم</h3>
              <span className="rounded-full bg-[#E5F2EE] px-2.5 py-0.5 text-[11px] font-bold text-[#123F46] dark:bg-[#168B78]/20 dark:text-[#BDE5D9]">
                {fardNames.filter(([k]) => !!todayPrayers[k]).length} / 5 فروض
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {fardNames.map(([k, label]) => {
                const done = !!todayPrayers[k]
                return (
                  <button key={k} onClick={() => togglePrayerDone(k)} className={'flex flex-col items-center gap-1 rounded-2xl border p-2 text-[11px] font-bold transition-all active:scale-95 ' + (done ? 'border-[#168B78] bg-[#168B78] text-white' : 'border-softgray bg-cream text-slate-600 dark:border-[#1E4D54] dark:bg-[#0B2529] dark:text-slate-300')}>
                    {done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                    <span>{label}</span>
                  </button>
                )
              })}
            </div>
            <div>
              <p className="mb-2 text-[11px] font-bold text-slate-500">سجل الشهر الحالي</p>
              <div className="grid grid-cols-7 gap-1 text-center text-[10px]">
                {Array.from({ length: cal.startWeekday }).map((_, i) => <span key={'e' + i} />)}
                {cal.cells.map(c => (
                  <div key={c.key} title={`${c.key}: ${c.done}/5`} className={'rounded-lg py-1 font-bold ' + (c.done === 5 ? 'bg-[#168B78] text-white' : c.done > 0 ? 'bg-[#BDE5D9] text-[#123F46] dark:bg-[#168B78]/35 dark:text-[#BDE5D9]' : 'bg-cream text-slate-400 dark:bg-[#0B2529]')}>
                    {c.day}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] flex items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="flex items-center gap-1.5 font-bold text-sm"><Compass size={17} className="text-[#168B78]" />بوصلة القبلة</h3>
              <p className="text-xs font-bold text-[#168B78]" dir="ltr">{qibla.degrees}° ({qibla.dirLabel})</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {heading !== null ? `اتجاه الموبايل الحالي: ${heading}° — وجّه السهم للأعلى` : 'وجّه الهاتف أفقياً؛ لو جهازك لا يدعم البوصلة اعتمد على الزاوية بالدرجات.'}
              </p>
            </div>
            <div className="relative grid h-20 w-20 shrink-0 place-items-center rounded-full border-2 border-[#168B78]/30 bg-cream dark:bg-[#0B2529]">
              <div className="transition-transform duration-200" style={{ transform: `rotate(${heading !== null ? (qibla.degrees - heading) : qibla.degrees}deg)` }}>
                <div className="mx-auto h-7 w-1 rounded-full bg-[#168B78]" />
                <div className="mx-auto -mt-1 h-2.5 w-2.5 rounded-full bg-[#F4B942]" />
              </div>
              <span className="absolute bottom-1 text-[9px] font-bold text-slate-400">الكعبة</span>
            </div>
          </div>
        </div>
      )}

      {sub === 'adhkar' && (
        <div className="space-y-3">
          <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-[#103238] flex flex-col items-center gap-3 text-center">
            <div className="flex w-full items-center justify-between">
              <span className="text-xs font-bold text-slate-500">المسبحة الإلكترونية</span>
              <div className="flex items-center gap-1.5">
                <select value={tasbeehTarget} onChange={e => setTasbeehTarget(Number(e.target.value))} className="rounded-xl border border-softgray bg-cream px-2 py-1 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]">
                  <option value={33}>هدف 33</option>
                  <option value={100}>هدف 100</option>
                  <option value={1000}>هدف 1000</option>
                </select>
                <button onClick={() => { setTasbeeh(0); ls.set('rfq_tasbeeh_count', 0) }} className="rounded-xl bg-slate-100 p-1.5 text-slate-500 dark:bg-[#0B2529]" aria-label="تصفير"><RotateCcw size={14} /></button>
              </div>
            </div>
            <button onClick={bumpTasbeeh} className="grid h-28 w-28 place-items-center rounded-full border-4 border-[#BDE5D9] bg-[#168B78] text-white shadow-md transition-transform active:scale-95">
              <div>
                <span className="block text-2xl font-extrabold tabular-nums">{tasbeeh}</span>
                <span className="text-[11px] font-bold text-[#BDE5D9]">اضغط للتسبيح</span>
              </div>
            </button>
            <p className="text-[11px] text-slate-500">الهدف الحالي: {tasbeehTarget} تسبيحة</p>
          </div>

          <div className="rounded-3xl bg-white p-3.5 shadow-sm dark:bg-[#103238] space-y-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-softgray bg-cream px-3 py-2 dark:border-[#1E4D54] dark:bg-[#0B2529]">
              <Search size={15} className="text-slate-400" />
              <input value={dhikrQ} onChange={e => setDhikrQ(e.target.value)} placeholder="ابحث في الأذكار أو الاستخارة أو السفر..." className="w-full bg-transparent text-xs outline-none" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ADHKAR_CATS.map(c => (
                <button key={c} onClick={() => { haptic(6); setDhikrCat(c); setDhikrQ('') }} className={'rounded-full px-3 py-1 text-[11px] font-bold transition-colors ' + (!dhikrQ && dhikrCat === c ? 'bg-[#123F46] text-white dark:bg-[#168B78]' : 'bg-cream text-slate-600 dark:bg-[#0B2529] dark:text-slate-300')}>
                  {c}
                </button>
              ))}
            </div>
          </div>

          {filteredAdhkar.map(item => {
            const rem = dhikrCounts[item.id] ?? item.count
            return (
              <div key={item.id} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
                <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="font-bold text-[#168B78]">{item.cat}</span>
                  <span>{item.ref}</span>
                </div>
                <p className="mb-3 text-sm leading-8">{item.text}</p>
                <div className="flex items-center justify-between">
                  <button onClick={() => { haptic(8); setDhikrCounts(c => ({ ...c, [item.id]: Math.max(0, (c[item.id] ?? item.count) - 1) })) }} className={'rounded-xl px-4 py-1.5 text-xs font-bold text-white transition-all active:scale-95 ' + (rem === 0 ? 'bg-slate-400' : 'bg-[#168B78]')}>
                    {rem === 0 ? <span className="inline-flex items-center gap-1"><Check size={13} />تم</span> : `متبقي ${rem}`}
                  </button>
                  <button onClick={() => setDhikrCounts(c => ({ ...c, [item.id]: item.count }))} className="text-slate-400" aria-label="إعادة"><RotateCcw size={14} /></button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {sub === 'radio' && (
        <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-[#103238] space-y-4 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#E5F2EE] text-[#168B78] dark:bg-[#168B78]/20">
            <Radio size={28} className={radioOn ? 'animate-pulse' : ''} />
          </div>
          <div>
            <h3 className="text-base font-extrabold">إذاعة القرآن الكريم من القاهرة</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">بث صوتي مباشر مع دعم أزرار التحكم من شاشة القفل وإشعارات النظام.</p>
          </div>
          <button onClick={toggleRadio} className={'inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold text-white transition-all active:scale-95 ' + (radioOn ? 'bg-amber-600' : 'bg-[#168B78]')}>
            {radioLoading ? 'جاري الاتصال...' : radioOn ? <><Volume2 size={18} />إيقاف الإذاعة</> : <><VolumeX size={18} />تشغيل البث المباشر</>}
          </button>
          {radioErr && <p className="text-xs font-semibold text-rose-600">{radioErr}</p>}
        </div>
      )}
    </div>
  )
}
