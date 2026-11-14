import { useEffect, useRef, useState } from 'react'
import { BookOpen, Check, Clock, Volume2, VolumeX, RotateCcw, Plus, Minus } from 'lucide-react'
import { ADHKAR, DAILY_PRAYERS, SURAHS, WORSHIP_META } from '../data/worship'

const ls = {
  get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
}

const todayKey = () => new Date().toISOString().slice(0, 10)

export default function Worship() {
  const [sub, setSub] = useState('quran')
  const [selectedSurah, setSelectedSurah] = useState(() => ls.get('rafeeq_last_surah') || 1)
  const [surahData, setSurahData] = useState(null)
  const [loadingSurah, setLoadingSurah] = useState(false)
  const [surahErr, setSurahErr] = useState('')
  const [fontSize, setFontSize] = useState(() => ls.get('rafeeq_quran_fs') || 22)
  const [searchQ, setSearchQ] = useState('')

  const [city, setCity] = useState(() => ls.get('rafeeq_prayer_city') || 'Cairo')
  const [prayers, setPrayers] = useState(() => ls.get('rafeeq_prayer_times') || null)
  const [loadingPrayers, setLoadingPrayers] = useState(false)

  const [kidName, setKidName] = useState(() => ls.get('rafeeq_kid_prayer_name') || 'الطفل 1')
  const [kidLog, setKidLog] = useState(() => ls.get('rafeeq_kid_prayers') || {})

  const [dhikrCounts, setDhikrCounts] = useState({})
  const [radioOn, setRadioOn] = useState(false)
  const audioRef = useRef(null)

  useEffect(() => {
    ls.set('rafeeq_quran_fs', fontSize)
  }, [fontSize])

  useEffect(() => {
    if (sub !== 'quran') return
    const cacheKey = `rafeeq_surah_uthmani_${selectedSurah}`
    const cached = ls.get(cacheKey)
    ls.set('rafeeq_last_surah', selectedSurah)
    if (cached) {
      setSurahData(cached)
      setSurahErr('')
      return
    }
    let cancelled = false
    setLoadingSurah(true)
    setSurahErr('')
    fetch(`${WORSHIP_META.quranApi}/surah/${selectedSurah}/${WORSHIP_META.quranEdition}`)
      .then(r => r.json())
      .then(j => {
        if (cancelled) return
        if (j?.code === 200 && j?.data?.ayahs) {
          const clean = { number: j.data.number, name: j.data.name, ayahs: j.data.ayahs.map(a => ({ n: a.numberInSurah, t: a.text })) }
          ls.set(cacheKey, clean)
          setSurahData(clean)
        } else {
          setSurahErr('تعذر تحميل السورة، تأكد من الاتصال بالإنترنت.')
        }
      })
      .catch(() => { if (!cancelled) setSurahErr('تعذر الاتصال بمصدر المصحف، تأكد من الإنترنت.') })
      .finally(() => { if (!cancelled) setLoadingSurah(false) })
    return () => { cancelled = true }
  }, [selectedSurah, sub])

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
    if (!audioRef.current) {
      audioRef.current = new Audio(WORSHIP_META.radioStream)
    }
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
  const todayChecked = kidLog[kidKey] || {}
  const toggleKidPrayer = pid => {
    const next = { ...kidLog, [kidKey]: { ...todayChecked, [pid]: !todayChecked[pid] } }
    setKidLog(next)
    ls.set('rafeeq_kid_prayers', next)
  }
  const doneCount = DAILY_PRAYERS.filter(p => todayChecked[p.id]).length

  const filteredSurahs = SURAHS.filter(([, name]) => !searchQ.trim() || name.includes(searchQ.trim()))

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

      {sub === 'quran' && (
        <div className="space-y-3">
          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
            <div className="mb-3 flex items-center justify-between gap-2">
              <input
                type="text"
                value={searchQ}
                onChange={e => setSearchQ(e.target.value)}
                placeholder="ابحث باسم السورة..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-700"
              />
              <div className="flex shrink-0 items-center gap-1">
                <button onClick={() => setFontSize(f => Math.max(16, f - 2))} className="rounded-xl bg-slate-100 p-2 dark:bg-slate-700" aria-label="تصغير الخط"><Minus size={14} /></button>
                <button onClick={() => setFontSize(f => Math.min(34, f + 2))} className="rounded-xl bg-slate-100 p-2 dark:bg-slate-700" aria-label="تكبير الخط"><Plus size={14} /></button>
              </div>
            </div>
            <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
              {filteredSurahs.map(([num, name, count]) => (
                <button
                  key={num}
                  onClick={() => setSelectedSurah(num)}
                  className={'rounded-xl px-2.5 py-1.5 text-xs font-semibold ' + (selectedSurah === num ? 'bg-[#047857] text-white' : 'bg-slate-100 dark:bg-slate-700')}
                >
                  {num}. {name} ({count})
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-800">
            {loadingSurah && <p className="py-6 text-center text-sm text-slate-500">جاري تحميل السورة من المصدر الموثوق...</p>}
            {surahErr && <p className="py-4 text-center text-sm text-red-600">{surahErr}</p>}
            {!loadingSurah && !surahErr && surahData && (
              <div>
                <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-700">
                  <h3 className="flex items-center gap-2 font-bold"><BookOpen size={18} className="text-emerald" />{surahData.name}</h3>
                  <div className="flex gap-2">
                    <button disabled={selectedSurah <= 1} onClick={() => setSelectedSurah(s => Math.max(1, s - 1))} className="rounded-xl bg-slate-100 px-3 py-1 text-xs font-bold disabled:opacity-40 dark:bg-slate-700">السابقة</button>
                    <button disabled={selectedSurah >= 114} onClick={() => setSelectedSurah(s => Math.min(114, s + 1))} className="rounded-xl bg-slate-100 px-3 py-1 text-xs font-bold disabled:opacity-40 dark:bg-slate-700">التالية</button>
                  </div>
                </div>
                <div className="leading-[2.2] text-right" style={{ fontSize: `${fontSize}px` }}>
                  {surahData.ayahs.map(a => (
                    <span key={a.n}>
                      {a.t}{' '}
                      <span className="mx-1 inline-block rounded-full bg-emerald/15 px-2 py-0.5 text-xs font-bold text-[#047857] dark:text-emerald">
                        {a.n}
                      </span>{' '}
                    </span>
                  ))}
                </div>
              </div>
            )}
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
                    <button
                      onClick={() => setDhikrCounts(c => ({ ...c, [item.id]: item.count }))}
                      className="rounded-xl bg-slate-100 p-2 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                      aria-label="إعادة العداد"
                    >
                      <RotateCcw size={14} />
                    </button>
                    <button
                      onClick={() => setDhikrCounts(c => ({ ...c, [item.id]: Math.max(0, (c[item.id] ?? item.count) - 1) }))}
                      className={'rounded-xl px-4 py-1.5 text-xs font-bold text-white ' + (rem === 0 ? 'bg-slate-400' : 'bg-[#047857]')}
                    >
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
