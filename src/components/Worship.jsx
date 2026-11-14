import { useEffect, useRef, useState } from 'react'
import { BookOpen, Check, Clock, Volume2, VolumeX, RotateCcw, Plus, Minus, Maximize2, Minimize2, Search, ChevronRight, ChevronLeft, X } from 'lucide-react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db, ensureAuth } from '../firebase'
import { ADHKAR, DAILY_PRAYERS, SURAHS, WORSHIP_META } from '../data/worship'

const ls = {
  get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
}

const todayKey = () => new Date().toISOString().slice(0, 10)

export default function Worship() {
  const [sub, setSub] = useState('quran')
  const [page, setPage] = useState(() => ls.get('rafeeq_last_mushaf_page') || 1)
  const [pageData, setPageData] = useState(null)
  const [loadingPage, setLoadingPage] = useState(false)
  const [pageErr, setPageErr] = useState('')
  const [fontSize, setFontSize] = useState(() => ls.get('rafeeq_quran_fs') || 22)
  const [fullScreen, setFullScreen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [searchQ, setSearchQ] = useState('')
  const [jumpInput, setJumpInput] = useState('')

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
  const audioRef = useRef(null)

  useEffect(() => { ls.set('rafeeq_quran_fs', fontSize) }, [fontSize])

  useEffect(() => {
    if (sub !== 'quran') return
    const pNum = Math.min(604, Math.max(1, Number(page) || 1))
    ls.set('rafeeq_last_mushaf_page', pNum)
    const cacheKey = `rafeeq_mushaf_p_${pNum}`
    const cached = ls.get(cacheKey)
    if (cached) {
      setPageData(cached)
      setPageErr('')
      return
    }
    let cancelled = false
    setLoadingPage(true)
    setPageErr('')
    fetch(`${WORSHIP_META.quranApi}/page/${pNum}/${WORSHIP_META.quranEdition}`)
      .then(r => r.json())
      .then(j => {
        if (cancelled) return
        if (j?.code === 200 && j?.data?.ayahs) {
          const ayahs = j.data.ayahs
          const first = ayahs[0]
          const clean = {
            page: pNum,
            juz: first?.juz || 1,
            surahName: first?.surah?.name || '',
            ayahs: ayahs.map(a => ({
              n: a.numberInSurah,
              t: a.text,
              surah: a.surah?.name || '',
              isStart: a.numberInSurah === 1
            }))
          }
          ls.set(cacheKey, clean)
          setPageData(clean)
        } else {
          setPageErr('تعذر تحميل الصفحة، اتأكد من الاتصال بالنت.')
        }
      })
      .catch(() => { if (!cancelled) setPageErr('مفيش اتصال بمصدر المصحف، اتأكد من النت.') })
      .finally(() => { if (!cancelled) setLoadingPage(false) })
    return () => { cancelled = true }
  }, [page, sub])

  const openSurahFirstPage = async surahNum => {
    setPickerOpen(false)
    setLoadingPage(true)
    setPageErr('')
    try {
      const r = await fetch(`${WORSHIP_META.quranApi}/surah/${surahNum}/${WORSHIP_META.quranEdition}`)
      const j = await r.json()
      const startPage = j?.data?.ayahs?.[0]?.page
      if (startPage) setPage(startPage)
    } catch {
      setPageErr('تعذر فتح السورة، اتأكد من النت.')
    } finally {
      setLoadingPage(false)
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
    if (!audioRef.current) audioRef.current = new Audio(WORSHIP_META.radioStream)
    if (radioOn) {
      audioRef.current.pause()
      setRadioOn(false)
    } else {
      audioRef.current.play().then(() => setRadioOn(true)).catch(() => setRadioOn(false))
    }
  }

  useEffect(() => () => { if (audioRef.current) audioRef.current.pause() }, [])

  const today = todayKey()
  const kidKey = `${today}__${kidName}`
  const activeLogs = famCode ? { ...kidLog, ...famShared } : kidLog
  const todayChecked = activeLogs[kidKey] || {}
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

  const toggleKidPrayer = async pid => {
    const merged = famCode ? { ...famShared, ...kidLog } : kidLog
    const cur = merged[kidKey] || {}
    const next = { ...merged, [kidKey]: { ...cur, [pid]: !cur[pid] } }
    setKidLog(next)
    ls.set('rafeeq_kid_prayers', next)
    if (famCode) { try { await ensureAuth(); await setDoc(doc(db, 'familyRooms', famCode), { logs: next, updatedAt: Date.now() }, { merge: true }) } catch {} }
  }
  const doneCount = DAILY_PRAYERS.filter(p => todayChecked[p.id]).length
  const filteredSurahs = SURAHS.filter(([, name]) => !searchQ.trim() || name.includes(searchQ.trim()))

  const mushafCard = (
    <div className={fullScreen ? 'fixed inset-0 z-50 flex flex-col bg-[#FBF7EE] p-4 text-navy dark:bg-slate-900 dark:text-slate-100' : 'rounded-3xl bg-[#FBF7EE] p-5 text-navy shadow-sm dark:bg-slate-800 dark:text-slate-100'}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 pb-3 dark:border-slate-700">
        <button
          onClick={() => setPickerOpen(true)}
          className="inline-flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2 text-xs font-bold shadow-sm dark:bg-slate-700"
        >
          <BookOpen size={15} className="text-[#047857] dark:text-emerald" />
          <span>{pageData?.surahName || 'اختر السورة'} · صفحة {page} / 604</span>
        </button>
        <div className="flex items-center gap-1.5">
          {pageData?.juz && <span className="rounded-xl bg-amber-100/80 px-2.5 py-1 text-[11px] font-bold text-amber-950 dark:bg-slate-700 dark:text-amber-300">الجزء {pageData.juz}</span>}
          <button onClick={() => setFontSize(f => Math.max(16, f - 2))} className="rounded-xl bg-white p-2 shadow-sm dark:bg-slate-700" aria-label="تصغير الخط"><Minus size={14} /></button>
          <button onClick={() => setFontSize(f => Math.min(34, f + 2))} className="rounded-xl bg-white p-2 shadow-sm dark:bg-slate-700" aria-label="تكبير الخط"><Plus size={14} /></button>
          <button onClick={() => setFullScreen(v => !v)} className="rounded-xl bg-white p-2 shadow-sm dark:bg-slate-700" aria-label="ملء الشاشة">
            {fullScreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      <div className={fullScreen ? 'flex-1 overflow-y-auto px-1 py-2' : 'min-h-[340px]'}>
        {loadingPage && <p className="py-10 text-center text-sm text-slate-500">جاري تحميل صفحة المصحف...</p>}
        {pageErr && <p className="py-8 text-center text-sm text-red-600">{pageErr}</p>}
        {!loadingPage && !pageErr && pageData && (
          <div className="text-justify leading-[2.3]" style={{ fontSize: `${fontSize}px` }}>
            {pageData.ayahs.map((a, idx) => (
              <span key={idx}>
                {a.isStart && (
                  <span className="my-3 block rounded-2xl border border-amber-300/70 bg-amber-100/50 py-1.5 text-center text-sm font-bold dark:border-slate-600 dark:bg-slate-700/60">
                    {a.surah}
                  </span>
                )}
                {a.t}{' '}
                <span className="mx-1 inline-block rounded-full bg-emerald/15 px-2 py-0.5 text-xs font-bold text-[#047857] dark:text-emerald">
                  {a.n}
                </span>{' '}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-amber-200/80 pt-3 dark:border-slate-700">
        <button disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))} className="inline-flex items-center gap-1 rounded-2xl bg-white px-4 py-2 text-xs font-bold shadow-sm disabled:opacity-40 dark:bg-slate-700">
          <ChevronRight size={15} />الصفحة السابقة
        </button>
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">صفحة {page} من 604</span>
        <button disabled={page >= 604} onClick={() => setPage(p => Math.min(604, p + 1))} className="inline-flex items-center gap-1 rounded-2xl bg-[#047857] px-4 py-2 text-xs font-bold text-white disabled:opacity-40">
          الصفحة التالية<ChevronLeft size={15} />
        </button>
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
        <div className="flex flex-wrap gap-2">
          {[['quran', 'المصحف'], ['prayers', 'المواقيت'], ['kids', 'صلوات الأطفال'], ['adhkar', 'الأذكار']].map(([k, l]) => (
            <button key={k} onClick={() => setSub(k)} className={'rounded-2xl px-3.5 py-2 text-xs font-bold ' + (sub === k ? 'bg-[#047857] text-white' : 'bg-slate-100 dark:bg-slate-700')}>
              {l}
            </button>
          ))}
        </div>
        <button onClick={toggleRadio} className={'inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-bold ' + (radioOn ? 'bg-navy text-amber-400' : 'bg-slate-100 dark:bg-slate-700')}>
          {radioOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          {radioOn ? 'إيقاف الإذاعة' : 'إذاعة القرآن'}
        </button>
      </div>

      {sub === 'quran' && mushafCard}

      {pickerOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-navy/60 p-4">
          <div className="flex max-h-[85vh] w-full max-w-md flex-col rounded-3xl bg-white p-5 text-right shadow-xl dark:bg-slate-800">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold">اختر السورة أو رقم الصفحة</h3>
              <button onClick={() => setPickerOpen(false)} className="rounded-xl bg-slate-100 p-1.5 dark:bg-slate-700"><X size={16} /></button>
            </div>
            <div className="mb-3 flex gap-2">
              <input
                type="number"
                min={1}
                max={604}
                value={jumpInput}
                onChange={e => setJumpInput(e.target.value)}
                placeholder="رقم الصفحة (1 - 604)"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-600 dark:bg-slate-700"
              />
              <button
                onClick={() => {
                  const n = Number(jumpInput)
                  if (n >= 1 && n <= 604) { setPage(n); setPickerOpen(false); setJumpInput('') }
                }}
                className="rounded-xl bg-[#047857] px-4 py-2 text-xs font-bold text-white"
              >
                انتقل
              </button>
            </div>
            <div className="relative mb-3">
              <Search size={15} className="absolute right-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQ}
                onChange={e => setSearchQ(e.target.value)}
                placeholder="ابحث باسم السورة..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-9 pl-3 text-sm dark:border-slate-600 dark:bg-slate-700"
              />
            </div>
            <div className="grid flex-1 grid-cols-2 gap-2 overflow-y-auto">
              {filteredSurahs.map(([num, name, count, type]) => (
                <button
                  key={num}
                  onClick={() => openSurahFirstPage(num)}
                  className="flex items-center justify-between rounded-2xl bg-slate-50 p-2.5 text-right text-xs font-bold hover:bg-emerald/10 dark:bg-slate-700/60"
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
        <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-800">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-bold"><Clock size={18} className="text-emerald" />مواقيت الصلاة</h3>
            <select value={city} onChange={e => setCity(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold dark:border-slate-600 dark:bg-slate-700">
              <option value="Cairo">القاهرة</option>
              <option value="Giza">الجيزة</option>
              <option value="Alexandria">الإسكندرية</option>
              <option value="Mansoura">المنصورة</option>
              <option value="Assiut">أسيوط</option>
            </select>
          </div>
          {loadingPrayers && !prayers && <p className="text-sm text-slate-500">جاري تحديث المواقيت...</p>}
          {prayers && (
            <div className="space-y-2">
              {prayers.hijri && <p className="text-xs text-slate-500 dark:text-slate-400">{prayers.hijri} · {prayers.date}</p>}
              {[['Fajr', 'الفجر'], ['Sunrise', 'الشروق'], ['Dhuhr', 'الظهر'], ['Asr', 'العصر'], ['Maghrib', 'المغرب'], ['Isha', 'العشاء']].map(([k, label]) => (
                <div key={k} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm dark:bg-slate-700/60">
                  <span className="font-semibold">{label}</span>
                  <span className="font-bold text-[#047857] dark:text-emerald" dir="ltr">{prayers.timings[k]}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {sub === 'kids' && (
        <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-800">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-bold">متابعة صلوات الأطفال ({today})</h3>
            <span className="rounded-xl bg-emerald/15 px-3 py-1 text-xs font-bold text-[#047857] dark:text-emerald">{doneCount} / 5</span>
          </div>
          <input
            type="text"
            value={kidName}
            onChange={e => { setKidName(e.target.value); ls.set('rafeeq_kid_prayer_name', e.target.value) }}
            placeholder="اسم الطفل أو اللقب"
            className="mb-4 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-700"
          />
          <div className="mb-4 rounded-2xl bg-slate-50 p-3 text-xs dark:bg-slate-700/50 space-y-2">
            <p className="font-bold">مشاركة العائلة (عشان صلوات الطفل تظهر للأب والأم لحظياً):</p>
            {famCode ? <div className="flex items-center justify-between gap-2"><span>كود الأسرة الحالي: <strong dir="ltr" className="text-[#047857] dark:text-emerald">{famCode}</strong></span><button onClick={() => { setFamCode(''); ls.set('rafeeq_fam_prayer_code', '') }} className="text-red-600 underline">فصل</button></div> : <div className="flex flex-wrap gap-2"><button onClick={createFamilyRoom} className="rounded-xl bg-[#047857] px-3 py-1.5 font-bold text-white">إنشاء كود أسرة</button><input value={joinInput} onChange={e => setJoinInput(e.target.value)} maxLength={6} placeholder="كود من 6 حروف" className="w-28 rounded-xl border border-slate-300 bg-white px-2 py-1 text-center dark:bg-slate-800" dir="ltr" /><button onClick={joinFamilyRoom} className="rounded-xl bg-slate-200 px-3 py-1.5 font-bold dark:bg-slate-600">انضمام</button></div>}
          </div>
          <div className="space-y-2">
            {DAILY_PRAYERS.map(p => {
              const checked = !!todayChecked[p.id]
              return (
                <button
                  key={p.id}
                  onClick={() => toggleKidPrayer(p.id)}
                  className={'flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold ' + (checked ? 'bg-[#047857] text-white' : 'bg-slate-100 dark:bg-slate-700')}
                >
                  <span>{p.name}</span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">{checked && <Check size={15} />}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {sub === 'adhkar' && (
        <div className="space-y-3">
          {ADHKAR.map(item => {
            const rem = dhikrCounts[item.id] ?? item.count
            return (
              <div key={item.id} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
                <p className="mb-2 text-sm leading-7">{item.text}</p>
                <div className="flex items-center justify-between gap-2 pt-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">{item.ref}</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setDhikrCounts(c => ({ ...c, [item.id]: item.count }))} className="rounded-xl bg-slate-100 p-2 text-slate-600 dark:bg-slate-700 dark:text-slate-300" aria-label="إعادة العداد"><RotateCcw size={14} /></button>
                    <button onClick={() => setDhikrCounts(c => ({ ...c, [item.id]: Math.max(0, (c[item.id] ?? item.count) - 1) }))} className={'rounded-xl px-4 py-1.5 text-xs font-bold text-white ' + (rem === 0 ? 'bg-slate-400' : 'bg-[#047857]')}>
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
