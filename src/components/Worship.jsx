import { useEffect, useRef, useState } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { BookOpen, Check, Clock, Volume2, VolumeX, RotateCcw, Search, ChevronRight, ChevronLeft, Play, Pause, ArrowRight } from 'lucide-react'
import { db, ensureAuth } from '../firebase'
import { ADHKAR, DAILY_PRAYERS, RECITERS, SURAHS, WORSHIP_META } from '../data/worship'

const ls = {
  get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
}

const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` }
const pad3 = n => String(n).padStart(3, '0')
const mushafSvgUrl = p => `https://cdn.jsdelivr.net/gh/mushafdatabase/MushafDatabase-Ligature-Based-SVG@ae5786ab08597f8123575dec4e774f1eca195e0f/SVG%20V1.01/${pad3(p)}.svg`

export default function Worship() {
  const [sub, setSub] = useState('quran')
  const [lastPage, setLastPage] = useState(() => ls.get('rafeeq_last_mushaf_page') || 1)
  const [lastSurah, setLastSurah] = useState(() => ls.get('rafeeq_last_mushaf_surah') || { num: 1, name: 'الفاتحة' })
  const [readingOpen, setReadingOpen] = useState(false)
  const [page, setPage] = useState(() => ls.get('rafeeq_last_mushaf_page') || 1)
  const [pageMeta, setPageMeta] = useState(null)
  const [svgFailed, setSvgFailed] = useState(false)
  const [loadingPage, setLoadingPage] = useState(false)
  const [pageRetry, setPageRetry] = useState(0)
  const [searchQ, setSearchQ] = useState('')
  const [jumpInput, setJumpInput] = useState('')

  const [reciter, setReciter] = useState(() => ls.get('rafeeq_reciter') || RECITERS[0].id)
  const [playingAudio, setPlayingAudio] = useState(false)
  const quranAudioRef = useRef(null)

  const [city, setCity] = useState(() => ls.get('rafeeq_prayer_city') || 'Cairo')
  const [prayers, setPrayers] = useState(() => ls.get('rafeeq_prayer_times') || null)
  const [loadingPrayers, setLoadingPrayers] = useState(false)

  const [kidName, setKidName] = useState(() => ls.get('rafeeq_kid_prayer_name') || 'الطفل 1')
  const [kidLog, setKidLog] = useState(() => ls.get('rafeeq_kid_prayers') || {})
  const [famCode, setFamCode] = useState(() => ls.get('rafeeq_fam_prayer_code') || '')
  const [joinInput, setJoinInput] = useState('')
  const [famShared, setFamShared] = useState({})

  const [dhikrCounts, setDhikrCounts] = useState({})
  const [radioOn, setRadioOn] = useState(false)
  const radioRef = useRef(null)

  // Handle mobile hardware back button when Mushaf full-screen reader is open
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
    const cacheKey = `rafeeq_mushaf_p_${pNum}`
    const cached = ls.get(cacheKey)
    if (cached) {
      setLoadingPage(false)
      setPageMeta(cached)
      if (cached.surahNum) {
        const sObj = { num: cached.surahNum, name: cached.surahName }
        setLastSurah(sObj); ls.set('rafeeq_last_mushaf_surah', sObj)
      }
      return
    }
    let cancelled = false
    setLoadingPage(true)
    fetch(`${WORSHIP_META.quranApi}/page/${pNum}/${WORSHIP_META.quranEdition}`)
      .then(r => r.json())
      .then(j => {
        if (cancelled) return
        if (j?.code === 200 && j?.data?.ayahs?.length) {
          const ayahs = j.data.ayahs, first = ayahs[0]
          const clean = {
            page: pNum,
            juz: first?.juz || 1,
            surahNum: first?.surah?.number || 1,
            surahName: first?.surah?.name || '',
            ayahs: ayahs.map(a => ({ n: a.numberInSurah, t: a.text, surah: a.surah?.name || '', isStart: a.numberInSurah === 1 }))
          }
          ls.set(cacheKey, clean)
          setPageMeta(clean)
          const sObj = { num: clean.surahNum, name: clean.surahName }
          setLastSurah(sObj); ls.set('rafeeq_last_mushaf_surah', sObj)
        }
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoadingPage(false) })
    return () => { cancelled = true }
  }, [page, readingOpen, pageRetry])

  const openPageFullScreen = pNum => {
    setPage(pNum)
    setReadingOpen(true)
  }

  const openSurahFullScreen = async surahNum => {
    setLoadingPage(true)
    setReadingOpen(true)
    try {
      const r = await fetch(`${WORSHIP_META.quranApi}/surah/${surahNum}/${WORSHIP_META.quranEdition}`)
      const j = await r.json()
      const startPage = j?.data?.ayahs?.[0]?.page
      if (startPage) setPage(startPage)
    } catch {} finally {
      setLoadingPage(false)
    }
  }

  const toggleSurahAudio = () => {
    const sNum = pageMeta?.surahNum || lastSurah?.num || 1
    const src = `${WORSHIP_META.audioCdn}/${reciter}/${sNum}.mp3`
    if (!quranAudioRef.current) quranAudioRef.current = new Audio()
    if (playingAudio) {
      quranAudioRef.current.pause()
      setPlayingAudio(false)
    } else {
      if (quranAudioRef.current.src !== src) quranAudioRef.current.src = src
      quranAudioRef.current.play().then(() => setPlayingAudio(true)).catch(() => setPlayingAudio(false))
    }
  }

  useEffect(() => {
    if (quranAudioRef.current && playingAudio) {
      quranAudioRef.current.pause()
      setPlayingAudio(false)
    }
    ls.set('rafeeq_reciter', reciter)
  }, [reciter])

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
            city,
            date: j.data.date?.readable || todayKey(),
            hijri: j.data.date?.hijri ? `${j.data.date.hijri.day} ${j.data.date.hijri.month?.ar || ''} ${j.data.date.hijri.year}` : '',
            timings: { Fajr: t.Fajr, Sunrise: t.Sunrise, Dhuhr: t.Dhuhr, Asr: t.Asr, Maghrib: t.Maghrib, Isha: t.Isha }
          }
          ls.set('rafeeq_prayer_times', payload)
          setPrayers(payload)
        }
      })
      .catch(() => {})
      .finally(() => setLoadingPrayers(false))
  }, [city, sub])

  const toggleRadio = () => {
    if (!radioRef.current) radioRef.current = new Audio(WORSHIP_META.radioStream)
    if (radioOn) { radioRef.current.pause(); setRadioOn(false) }
    else { radioRef.current.play().then(() => setRadioOn(true)).catch(() => setRadioOn(false)) }
  }

  useEffect(() => () => {
    if (radioRef.current) radioRef.current.pause()
    if (quranAudioRef.current) quranAudioRef.current.pause()
  }, [])

  useEffect(() => {
    if (!famCode) return
    const unsub = onSnapshot(doc(db, 'familyRooms', famCode), snap => {
      if (snap.exists()) setFamShared(snap.data().logs || {})
    }, () => {})
    return () => unsub()
  }, [famCode])

  const createFamilyRoom = async () => {
    const code = Math.random().toString(36).slice(2, 8).toUpperCase()
    await ensureAuth()
    await setDoc(doc(db, 'familyRooms', code), { logs: kidLog, updatedAt: Date.now() }, { merge: true })
    setFamCode(code); ls.set('rafeeq_fam_prayer_code', code)
  }

  const joinFamilyRoom = () => {
    const c = joinInput.trim().toUpperCase()
    if (c.length === 6) { setFamCode(c); ls.set('rafeeq_fam_prayer_code', c); setJoinInput('') }
  }

  const today = todayKey()
  const kidKey = `${today}__${kidName}`
  const activeLogs = famCode ? { ...kidLog, ...famShared } : kidLog
  const todayChecked = activeLogs[kidKey] || {}

  const toggleKidPrayer = async pid => {
    const merged = famCode ? { ...famShared, ...kidLog } : kidLog
    const cur = merged[kidKey] || {}
    const next = { ...merged, [kidKey]: { ...cur, [pid]: !cur[pid] } }
    setKidLog(next); ls.set('rafeeq_kid_prayers', next)
    if (famCode) { try { await ensureAuth(); await setDoc(doc(db, 'familyRooms', famCode), { logs: next, updatedAt: Date.now() }, { merge: true }) } catch {} }
  }

  const doneCount = DAILY_PRAYERS.filter(p => todayChecked[p.id]).length
  const filteredSurahs = SURAHS.filter(([, name]) => !searchQ.trim() || name.includes(searchQ.trim()))

  if (readingOpen) {
    return (
      <div className="fixed inset-0 z-[70] flex flex-col bg-[#FBF7EE] text-navy" dir="rtl">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-amber-200/70 bg-[#FBF7EE] px-3 py-2.5 text-xs font-bold text-slate-700">
          <button onClick={() => setReadingOpen(false)} className="inline-flex w-fit items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 shadow-sm">
            <ArrowRight size={14} />رجوع
          </button>
          <div className="text-center"><span className="block text-sm font-extrabold text-[#123F46]">{pageMeta?.surahName || lastSurah?.name || 'المصحف الشريف'}</span><span className="mt-0.5 block text-[10px] font-medium text-slate-500">الجزء {pageMeta?.juz || '—'}</span></div>
          <span className="justify-self-end rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 tabular-nums">صفحة {page} / 604</span>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-y-auto px-2 py-2">
          {!svgFailed ? (
            <img
              src={mushafSvgUrl(page)}
              alt={`صفحة ${page} من مصحف المدينة`}
              onError={() => { setSvgFailed(true); setLoadingPage(false) }}
              className="max-h-full w-auto max-w-full object-contain"
            />
          ) : loadingPage ? (
            <p className="text-sm text-slate-500">جاري تحميل الصفحة...</p>
          ) : (
            <div className="max-w-sm rounded-2xl border border-amber-200 bg-white/80 p-5 text-center">
              <BookOpen size={25} className="mx-auto text-[#B18A43]" />
              <p className="mt-2 text-sm font-bold text-[#123F46]">مش قادرين نحمّل صورة الصفحة دلوقتي</p>
              <p className="mt-1 text-xs leading-6 text-slate-500">اتأكد من اتصال الإنترنت وحاول تاني. عرض المصحف بيكون بصورة الصفحة الأصلية.</p>
              <button onClick={() => { setSvgFailed(false); setLoadingPage(true); setPageRetry(v => v + 1) }} className="mt-3 rounded-xl bg-[#0F7A68] px-4 py-2 text-xs font-bold text-white">إعادة المحاولة</button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/70 bg-white/80 px-3 py-2 text-xs">
          <button disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))} className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-bold shadow-sm disabled:opacity-40">
            <ChevronRight size={14} />السابقة
          </button>
          <div className="flex items-center gap-2">
            <button onClick={toggleSurahAudio} className="inline-flex items-center gap-1 rounded-xl bg-[#0F7A68] px-3 py-1.5 font-bold text-white">
              {playingAudio ? <Pause size={13} /> : <Play size={13} />}
              {playingAudio ? 'إيقاف' : 'استماع'}
            </button>
            <span className="font-bold text-slate-600">{page} / 604</span>
          </div>
          <button disabled={page >= 604} onClick={() => setPage(p => Math.min(604, p + 1))} className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-bold shadow-sm disabled:opacity-40">
            التالية<ChevronLeft size={14} />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
        <div className="flex flex-wrap gap-2">
          {[['quran', 'المصحف'], ['prayers', 'المواقيت'], ['kids', 'صلوات الأطفال'], ['adhkar', 'الأذكار']].map(([k, l]) => (
            <button key={k} onClick={() => setSub(k)} className={'rounded-2xl px-3.5 py-2 text-xs font-bold ' + (sub === k ? 'bg-[#0F7A68] text-white' : 'bg-slate-100 dark:bg-slate-700')}>{l}</button>
          ))}
        </div>
        <button onClick={toggleRadio} className={'inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-bold ' + (radioOn ? 'bg-navy text-amber-400' : 'bg-slate-100 dark:bg-slate-700')}>
          {radioOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          {radioOn ? 'إيقاف الإذاعة' : 'إذاعة القرآن'}
        </button>
      </div>

      {sub === 'quran' && (
        <div className="space-y-3">
          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 font-bold"><BookOpen size={18} className="text-emerald" />مصحف المدينة (604 صفحة)</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">آخر قراءة: {lastSurah?.name || 'الفاتحة'} — صفحة {lastPage}</p>
              </div>
              <button onClick={() => openPageFullScreen(lastPage)} className="rounded-2xl bg-[#0F7A68] px-4 py-2 text-xs font-bold text-white">
                استكمال من صفحة {lastPage}
              </button>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">اختار القارئ للتلاوة (يعمل بالإنترنت):</label>
              <select value={reciter} onChange={e => setReciter(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-600 dark:bg-slate-700">
                {RECITERS.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>

            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                max={604}
                value={jumpInput}
                onChange={e => setJumpInput(e.target.value)}
                placeholder="انتقل لصفحة (1 - 604)"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-600 dark:bg-slate-700"
              />
              <button onClick={() => { const n = Number(jumpInput); if (n >= 1 && n <= 604) { setJumpInput(''); openPageFullScreen(n) } }} className="rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white dark:bg-[#0F7A68]">فتح الصفحة</button>
            </div>

            <div className="relative">
              <Search size={15} className="absolute right-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQ}
                onChange={e => setSearchQ(e.target.value)}
                placeholder="دور باسم السورة (مثلاً: البقرة، الكهف، يس)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-9 pl-3 text-sm dark:border-slate-600 dark:bg-slate-700"
              />
            </div>

            <div className="grid max-h-72 grid-cols-2 gap-2 overflow-y-auto">
              {filteredSurahs.map(([num, name, count, type]) => (
                <button
                  key={num}
                  onClick={() => openSurahFullScreen(num)}
                  className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 text-right text-xs font-bold hover:bg-emerald/10 dark:bg-slate-700/60"
                >
                  <span>{num}. {name}</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">{count} · {type}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {sub === 'prayers' && (
        <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-[#103238]">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-bold"><Clock size={18} className="text-emerald" />مواقيت الصلاة</h3>
            <select value={city} onChange={e => setCity(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold dark:border-slate-600 dark:bg-slate-700">
              <option value="Cairo">القاهرة</option><option value="Giza">الجيزة</option><option value="Alexandria">الإسكندرية</option><option value="Mansoura">المنصورة</option><option value="Assiut">أسيوط</option>
            </select>
          </div>
          {loadingPrayers && !prayers && <p className="text-sm text-slate-500">جاري تحديث المواقيت...</p>}
          {prayers && (
            <div className="space-y-2">
              {prayers.hijri && <p className="text-xs text-slate-500 dark:text-slate-400">{prayers.hijri} · {prayers.date}</p>}
              {[['Fajr', 'الفجر'], ['Sunrise', 'الشروق'], ['Dhuhr', 'الظهر'], ['Asr', 'العصر'], ['Maghrib', 'المغرب'], ['Isha', 'العشاء']].map(([k, label]) => (
                <div key={k} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm dark:bg-slate-700/60">
                  <span className="font-semibold">{label}</span>
                  <span className="font-bold text-[#168B78] dark:text-emerald" dir="ltr">{prayers.timings[k]}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {sub === 'kids' && (
        <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-[#103238]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-bold">متابعة صلوات الأطفال ({today})</h3>
            <span className="rounded-xl bg-emerald/15 px-3 py-1 text-xs font-bold text-[#168B78] dark:text-emerald">{doneCount} / 5</span>
          </div>
          <input type="text" value={kidName} onChange={e => { setKidName(e.target.value); ls.set('rafeeq_kid_prayer_name', e.target.value) }} placeholder="اسم الطفل أو اللقب" className="mb-4 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-700" />
          <div className="mb-4 rounded-2xl bg-slate-50 p-3 text-xs dark:bg-slate-700/50 space-y-2">
            <p className="font-bold">مشاركة العائلة (عشان صلوات الطفل تظهر للأب والأم لحظياً):</p>
            {famCode ? <div className="flex items-center justify-between gap-2"><span>كود الأسرة الحالي: <strong dir="ltr" className="text-[#168B78] dark:text-emerald">{famCode}</strong></span><button onClick={() => { setFamCode(''); ls.set('rafeeq_fam_prayer_code', '') }} className="text-red-600 underline">فصل</button></div>
              : <div className="flex flex-wrap gap-2"><button onClick={createFamilyRoom} className="rounded-xl bg-[#0F7A68] px-3 py-1.5 font-bold text-white">إنشاء كود أسرة</button><input value={joinInput} onChange={e => setJoinInput(e.target.value)} maxLength={6} placeholder="كود من 6 حروف" className="w-28 rounded-xl border border-slate-300 bg-white px-2 py-1 text-center dark:bg-[#103238]" dir="ltr" /><button onClick={joinFamilyRoom} className="rounded-xl bg-slate-200 px-3 py-1.5 font-bold dark:bg-slate-600">انضمام</button></div>}
          </div>
          <div className="space-y-2">
            {DAILY_PRAYERS.map(p => {
              const checked = !!todayChecked[p.id]
              return <button key={p.id} onClick={() => toggleKidPrayer(p.id)} className={'flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold ' + (checked ? 'bg-[#0F7A68] text-white' : 'bg-slate-100 dark:bg-slate-700')}>
                <span>{p.name}</span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">{checked && <Check size={15} />}</span>
              </button>
            })}
          </div>
        </div>
      )}

      {sub === 'adhkar' && (
        <div className="space-y-3">
          {ADHKAR.map(item => {
            const rem = dhikrCounts[item.id] ?? item.count
            return (
              <div key={item.id} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
                <p className="mb-2 text-sm leading-7">{item.text}</p>
                <div className="flex items-center justify-between gap-2 pt-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">{item.ref}</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setDhikrCounts(c => ({ ...c, [item.id]: item.count }))} className="rounded-xl bg-slate-100 p-2 text-slate-600 dark:bg-slate-700 dark:text-slate-300" aria-label="إعادة العداد"><RotateCcw size={14} /></button>
                    <button onClick={() => setDhikrCounts(c => ({ ...c, [item.id]: Math.max(0, (c[item.id] ?? item.count) - 1) }))} className={'rounded-xl px-4 py-1.5 text-xs font-bold text-white ' + (rem === 0 ? 'bg-slate-400' : 'bg-[#0F7A68]')}>
                      {rem === 0 ? 'تم' : `المتبقي: ${rem}`}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        المصدر: {WORSHIP_META.source} · آخر مراجعة: {WORSHIP_META.verifiedAt}
      </p>
    </div>
  )
}
