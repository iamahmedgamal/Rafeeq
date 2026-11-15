import { useEffect, useRef, useState } from 'react'
import { BookOpen, Bookmark, Check, Clock, Download, Trash2, Volume2, VolumeX, RotateCcw, Search, ChevronRight, ChevronLeft, Play, Pause, ArrowRight } from 'lucide-react'
import { ADHKAR, RECITERS, SURAHS, WORSHIP_META } from '../data/worship'
import {
  clearMushafCache,
  countCachedMushafPages,
  downloadMushafRange,
  fetchAndCacheMushafPage,
  JUZ_START_PAGES
} from '../utils/mushafCache'

const ls = {
  get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
}

export default function Worship() {
  const [sub, setSub] = useState('quran')
  const [lastPage, setLastPage] = useState(() => ls.get('rafeeq_last_mushaf_page') || 1)
  const [lastSurah, setLastSurah] = useState(() => ls.get('rafeeq_last_mushaf_surah') || { num: 1, name: 'الفاتحة' })
  const [bookmarks, setBookmarks] = useState(() => ls.get('rafeeq_mushaf_bookmarks') || [])
  const [readingOpen, setReadingOpen] = useState(false)
  const [page, setPage] = useState(() => ls.get('rafeeq_last_mushaf_page') || 1)
  const [pageMeta, setPageMeta] = useState(null)
  const [blobUrl, setBlobUrl] = useState(null)
  const [svgFailed, setSvgFailed] = useState(false)
  const [loadingPage, setLoadingPage] = useState(false)
  const [pageRetry, setPageRetry] = useState(0)
  const [searchQ, setSearchQ] = useState('')
  const [jumpInput, setJumpInput] = useState('')
  const [juzPick, setJuzPick] = useState(1)

  const [cachedCount, setCachedCount] = useState(0)
  const [dlState, setDlState] = useState({ busy: false, done: 0, total: 0, failed: 0 })
  const dlAbortRef = useRef(null)

  const [reciter, setReciter] = useState(() => ls.get('rafeeq_reciter') || RECITERS[0].id)
  const [playingAudio, setPlayingAudio] = useState(false)
  const quranAudioRef = useRef(null)

  const [city, setCity] = useState(() => ls.get('rafeeq_prayer_city') || 'Cairo')
  const [prayers, setPrayers] = useState(() => ls.get('rafeeq_prayer_times') || null)
  const [loadingPrayers, setLoadingPrayers] = useState(false)

  const [dhikrCounts, setDhikrCounts] = useState({})
  const [radioOn, setRadioOn] = useState(false)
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
    setLoadingPage(true)

    let activeUrl = null
    const ctrl = new AbortController()

    fetchAndCacheMushafPage(pNum, ctrl.signal)
      .then(res => {
        if (ctrl.signal.aborted) return
        activeUrl = res.blobUrl
        setBlobUrl(res.blobUrl)
        setSvgFailed(false)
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

  const openPageFullScreen = pNum => {
    setPage(pNum)
    setReadingOpen(true)
  }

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
    if (playingAudio) {
      quranAudioRef.current?.pause()
      setPlayingAudio(false)
      return
    }
    if (quranAudioRef.current) {
      quranAudioRef.current.src = `${WORSHIP_META.audioCdn}/${reciter}/${sNum}.mp3`
      quranAudioRef.current.play().then(() => setPlayingAudio(true)).catch(() => setPlayingAudio(false))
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
        }
      })
      .catch(() => {})
      .finally(() => setLoadingPrayers(false))
  }, [sub, city])

  const toggleRadio = () => {
    if (!radioRef.current) return
    if (radioOn) { radioRef.current.pause(); setRadioOn(false) }
    else { radioRef.current.play().then(() => setRadioOn(true)).catch(() => setRadioOn(false)) }
  }

  const filteredSurahs = SURAHS.filter(s => !searchQ || s[1].includes(searchQ.trim()))
  const prayerNames = [['Fajr', 'الفجر'], ['Sunrise', 'الشروق'], ['Dhuhr', 'الظهر'], ['Asr', 'العصر'], ['Maghrib', 'المغرب'], ['Isha', 'العشاء']]
  const isBookmarked = bookmarks.includes(page)

  if (readingOpen) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[#FBF6E9] text-[#1A1A1A]" dir="rtl">
        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 border-b border-amber-200/70 bg-white/90 px-3 py-2 text-xs font-bold">
          <button onClick={() => setReadingOpen(false)} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-slate-700">
            <ArrowRight size={15} />رجوع
          </button>
          <div className="text-center">
            <span className="block text-sm font-extrabold text-[#123F46]">{pageMeta?.surahName || lastSurah?.name || 'المصحف الشريف'}</span>
            <span className="mt-0.5 block text-[10px] font-medium text-slate-500">الجزء {pageMeta?.juz || '—'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => toggleBookmark(page)} aria-label="علامة مرجعية" className={'rounded-lg border p-1.5 ' + (isBookmarked ? 'border-[#B18A43] bg-[#B18A43]/15 text-[#B18A43]' : 'border-amber-200 bg-white text-slate-500')}>
              <Bookmark size={14} fill={isBookmarked ? 'currentColor' : 'none'} />
            </button>
            <span className="rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 tabular-nums">صفحة {page} / 604</span>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-y-auto px-2 py-2">
          {loadingPage ? (
            <p className="text-sm text-slate-500">جاري تحميل الصفحة...</p>
          ) : !svgFailed && blobUrl ? (
            <img src={blobUrl} alt={`صفحة ${page} من مصحف المدينة`} className="max-h-full w-auto max-w-full object-contain" />
          ) : pageMeta?.ayahs?.length ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-white/90 p-5 text-right leading-9" style={{ fontFamily: "'Amiri', serif" }}>
              <p className="mb-2 text-center text-xs font-bold text-[#B18A43]">وضع النص المحفوظ (صورة الصفحة غير محملة أوفلاين)</p>
              <p className="text-lg">
                {pageMeta.ayahs.map((a, i) => (
                  <span key={i}>{a.t} <span className="mx-1 text-xs font-bold text-[#168B78]">({a.n})</span> </span>
                ))}
              </p>
            </div>
          ) : (
            <div className="max-w-sm rounded-2xl border border-amber-200 bg-white/80 p-5 text-center">
              <BookOpen size={25} className="mx-auto text-[#B18A43]" />
              <p className="mt-2 text-sm font-bold text-[#123F46]">تعذر تحميل الصفحة بدون إنترنت</p>
              <p className="mt-1 text-xs leading-6 text-slate-500">نزّل الجزء أو الصفحات من قائمة المصحف أثناء توفر الإنترنت لقراءتها أوفلاين لاحقاً.</p>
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
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
        <div className="flex gap-1.5">
          {[['quran', 'المصحف'], ['prayers', 'المواقيت'], ['adhkar', 'الأذكار']].map(([k, l]) => (
            <button key={k} onClick={() => setSub(k)} className={'rounded-2xl px-3.5 py-2 text-xs font-bold ' + (sub === k ? 'bg-[#168B78] text-white' : 'bg-slate-100 dark:bg-slate-700')}>{l}</button>
          ))}
        </div>
        <button onClick={toggleRadio} className={'inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-bold ' + (radioOn ? 'bg-amber-600 text-white' : 'bg-slate-100 dark:bg-slate-700')}>
          {radioOn ? <Volume2 size={15} /> : <VolumeX size={15} />} إذاعة القرآن
        </button>
        <audio ref={radioRef} src={WORSHIP_META.radioUrl} />
      </div>

      {sub === 'quran' && (
        <div className="space-y-3">
          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500">استكمال القراءة</p>
                <p className="text-sm font-bold">{lastSurah?.name || 'الفاتحة'} · صفحة {lastPage}</p>
              </div>
              <button onClick={() => openPageFullScreen(lastPage)} className="rounded-2xl bg-[#168B78] px-4 py-2 text-xs font-bold text-white">متابعة القراءة</button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-softgray pt-3 dark:border-[#1E4D54]">
              <select value={reciter} onChange={e => { setReciter(e.target.value); ls.set('rafeeq_reciter', e.target.value) }} className="flex-1 rounded-xl border border-slate-200 bg-cream px-2.5 py-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]">
                {RECITERS.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <input value={jumpInput} onChange={e => setJumpInput(e.target.value)} type="number" min="1" max="604" placeholder="صفحة 1-604" className="w-24 rounded-xl border border-slate-200 bg-cream px-2.5 py-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]" />
              <button onClick={() => { const n = Number(jumpInput); if (n >= 1 && n <= 604) { setJumpInput(''); openPageFullScreen(n) } }} className="rounded-xl bg-navy px-3 py-2 text-xs font-bold text-white">فتح</button>
            </div>
          </div>

          <div className="rounded-3xl border border-softgray bg-white p-4 shadow-sm dark:border-[#1E4D54] dark:bg-[#103238]">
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
          </div>

          {!!bookmarks.length && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-white p-3 shadow-sm dark:bg-[#103238]">
              <span className="text-xs font-bold text-gold">علامات مرجعية:</span>
              {bookmarks.map(p => (
                <button key={p} onClick={() => openPageFullScreen(p)} className="rounded-lg bg-gold/15 px-2.5 py-1 text-xs font-bold text-gold">صفحة {p}</button>
              ))}
            </div>
          )}

          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
            <div className="mb-3 flex items-center gap-2 rounded-xl border border-softgray bg-cream px-3 py-2 dark:border-[#1E4D54] dark:bg-[#0B2529]">
              <Search size={15} className="text-slate-400" />
              <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="ابحث عن سورة..." className="w-full bg-transparent text-xs outline-none" />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {filteredSurahs.map(s => (
                <button key={s[0]} onClick={() => openPageFullScreen(s[2])} className="flex items-center justify-between rounded-2xl border border-softgray bg-cream px-3 py-2.5 text-right text-xs font-bold hover:border-emerald/40 dark:border-[#1E4D54] dark:bg-[#0B2529]">
                  <span>{s[0]}. {s[1]}</span>
                  <span className="text-[10px] text-slate-500">ص {s[2]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {sub === 'prayers' && (
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-bold"><Clock size={18} className="text-emerald" />مواقيت الصلاة</h3>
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
                  <div key={k} className="flex items-center justify-between rounded-2xl bg-cream px-3 py-2.5 text-xs dark:bg-[#0B2529]">
                    <span className="font-bold">{label}</span>
                    <span className="font-bold text-[#168B78] dark:text-emerald" dir="ltr">{prayers.timings[k]}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {sub === 'adhkar' && (
        <div className="space-y-3">
          {ADHKAR.map(item => {
            const rem = dhikrCounts[item.id] ?? item.count
            return (
              <div key={item.id} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
                <p className="mb-2 text-sm leading-7">{item.text}</p>
                <div className="flex items-center justify-between">
                  <button onClick={() => setDhikrCounts(c => ({ ...c, [item.id]: Math.max(0, (c[item.id] ?? item.count) - 1) }))} className={'rounded-xl px-4 py-1.5 text-xs font-bold text-white ' + (rem === 0 ? 'bg-slate-400' : 'bg-[#168B78]')}>
                    {rem === 0 ? <span className="inline-flex items-center gap-1"><Check size={13} />تم</span> : `متبقي ${rem}`}
                  </button>
                  <button onClick={() => setDhikrCounts(c => ({ ...c, [item.id]: item.count }))} className="text-slate-400" aria-label="إعادة"><RotateCcw size={14} /></button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
