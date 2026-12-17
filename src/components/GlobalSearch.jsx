import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen, Bus, FileText, Globe, GraduationCap, Landmark, LayoutGrid, MapPin,
  MessageSquare, Search, ShoppingBag, Siren, Train, Volume2, X
} from 'lucide-react'
import {
  buildEgyptSchoolSearchRecords, buildGlobalSearchIndex, countLine, countOthers, foldSearchText,
  groupGlobalResults, searchGlobalIndex, searchGroupLabel, suggestGlobalSearches
} from '../utils/globalSearch'
import { loadEgyptSchoolsInfo } from '../data/schools'
import { pushRecentSearch } from '../utils/recentSections'
import { answerRouteQuery } from '../utils/routePlanner'
import RouteAnswerCard from './RouteAnswerCard'
import { productsSearchAssistantText as psa } from '../utils/productsSearchAssistantI18n'

const GROUP_ICONS = {
  services: Landmark, offices: MapPin, products: ShoppingBag, schools: GraduationCap,
  quran: BookOpen, adhkar: BookOpen, radio: Volume2, worship: BookOpen,
  metro: Train, trains: Train, lrt: Train, monorail: Train, brt: Bus, buses: Bus,
  microbus: Bus, intercity: Bus,
  visas: FileText, embassies: Globe, emergency: Siren, sections: LayoutGrid, assistant: MessageSquare
}

const lsGet = (k, f) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? f } catch { return f } }
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }

const PER_GROUP = 5


export default function GlobalSearch({ openPortal, openService, sections = [], t = (k => k), lang = 'ar', remoteCfg = {}, live = null, originPoint = null }) {
  const en = lang === 'en'
  const [q, setQ] = useState('')
  const [focused, setFocused] = useState(false)
  const [activeIdx, setActiveIdx] = useState(0)
  const [recentQ, setRecentQ] = useState(() => pushRecentSearch(lsGet('rfq_recent_searches', []), ''))
  const [egyptSchools, setEgyptSchools] = useState(null) // null until the lazy directory chunk loads
  const [schoolsLoadFailed, setSchoolsLoadFailed] = useState(false)
  const [schoolsLoading, setSchoolsLoading] = useState(false)
  const egyptRequested = useRef(false)
  const input = useRef(null)
  const listRef = useRef(null)

  // The 831-school directory stays out of the main bundle: load it on first focus, then merge its records.
  // One shared request: a blur before it finishes no longer drops the result, and a failed load can be retried on the next focus.
  const mounted = useRef(true)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])
  useEffect(() => {
    if (foldSearchText(q).length < 2 || egyptRequested.current || egyptSchools) return
    egyptRequested.current = true
    setSchoolsLoading(true)
    loadEgyptSchoolsInfo()
      .then(rows => { if (mounted.current) { setEgyptSchools(buildEgyptSchoolSearchRecords(rows)); setSchoolsLoadFailed(false); setSchoolsLoading(false) } })
      .catch(() => { egyptRequested.current = false; if(mounted.current){setSchoolsLoadFailed(true);setSchoolsLoading(false)} })
  }, [q, egyptSchools])

  const index = useMemo(() => buildGlobalSearchIndex({ lang, sections, live }), [lang, sections, live])
  const fullIndex = useMemo(() => egyptSchools?.length ? index.concat(egyptSchools) : index, [index, egyptSchools])
  const queryKey = foldSearchText(q)
  const disabledTabs = (Array.isArray(remoteCfg.disabledTabs) ? remoteCfg.disabledTabs : [])
    .filter(id => !live?.cards?.some(row => row.id === id && row.state))
  const results = useMemo(
    () => searchGlobalIndex(fullIndex, queryKey, { live, disabledTabs }),
    [fullIndex, queryKey, live, remoteCfg.disabledTabs])

  // «من الجيزة للمعادي» مش بحث بالكلمة، ده سؤال مسار: بيتحسب لوحده وبيتعرض فوق النتائج.
  const routeAnswer = useMemo(
    () => (queryKey.length >= 4 ? answerRouteQuery(q, { originPoint }) : null),
    [q, queryKey, originPoint])
  // The same record often arrives twice from two sources, and a section that matched on one weak word
  // should not sit above one that matched the query exactly. Rank on the title, merge duplicates on the
  // title plus where the row goes, then order the sections by their best row.
  const rankOf = record => {
    const title = foldSearchText(record.title || '')
    if (!queryKey) return 3
    if (title === queryKey) return 0
    if (title.startsWith(queryKey)) return 1
    if (title.includes(queryKey)) return 2
    return 3
  }
  const dedupeKey = record => [foldSearchText(record.title || ''), record.tab || '', (record.intent && (record.intent.serviceId || record.intent.sub || record.intent.query)) || ''].join('|')
  const ranked = useMemo(() => {
    const seen = new Set(), out = []
    for (const record of results) { const key = dedupeKey(record); if (seen.has(key)) continue; seen.add(key); out.push(record) }
    return out
  }, [results])
  const [expanded, setExpanded] = useState(() => new Set())
  useEffect(() => { setExpanded(new Set()) }, [queryKey])
  const groups = useMemo(() => {
    const sortItems = g => ({ ...g, items: g.items.slice().sort((a, b) => rankOf(a) - rankOf(b)) })
    const base = groupGlobalResults(ranked, { perGroup: PER_GROUP }).map(sortItems)
    const wide = groupGlobalResults(ranked, { perGroup: 200 }).map(sortItems)
    const byGroup = new Map(wide.map(g => [g.group, g]))
    const best = g => g.items.reduce((min, record) => Math.min(min, rankOf(record)), 3)
    return base
      .map(g => expanded.has(g.group) && byGroup.get(g.group) ? { ...byGroup.get(g.group), overflow: 0 } : g)
      .sort((a, b) => best(a) - best(b) || b.items.length - a.items.length)
  }, [ranked, queryKey, expanded])
  // Flattened display order for keyboard navigation and Enter-picks-first.
  const flat = useMemo(() => groups.flatMap(g => g.items), [groups])
  // A query that finds nothing gets a way forward instead of a wall: rows that do exist once the weakest
  // word is dropped, and one action.
  const fallback = useMemo(
    () => (queryKey.length >= 2 && !results.length ? suggestGlobalSearches(fullIndex, queryKey, { live, disabledTabs, raw: q }) : null),
    [queryKey, results.length, fullIndex, live, remoteCfg.disabledTabs])

  const choose = result => {
    if (!result) return
    const nr = pushRecentSearch(recentQ, result.title)
    setRecentQ(nr); lsSet('rfq_recent_searches', nr)
    const intent = result.intent || {}
    if (intent.serviceId) openService(intent.serviceId)
    else if (result.tab === 'schools') openPortal('schools', intent)
    else if (result.tab === 'worship') openPortal('worship', { sub: intent.sub, page: intent.page })
    else if (result.tab === 'transit') openPortal('transit', intent)
    else if (result.tab === 'products') openPortal('products', { query: intent.query || result.title })
    else if (result.tab === 'abroad') openPortal('abroad', intent.section ? intent : { section: 'embassies' })
    else openPortal(result.tab)
    setQ('')
    input.current?.blur()
  }
  const clear = () => { setQ(''); input.current?.focus() }

  const onKeyDown = e => {
    if (e.key === 'Escape' && q) { e.preventDefault(); clear(); return }
    if (!flat.length) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const next = (activeIdx + (e.key === 'ArrowDown' ? 1 : -1) + flat.length) % flat.length
      setActiveIdx(next)
      listRef.current?.querySelector(`#rfq-search-opt-${next}`)?.scrollIntoView({ block: 'nearest' })
    } else if (e.key === 'Home') { e.preventDefault(); setActiveIdx(0) }
    else if (e.key === 'End') { e.preventDefault(); setActiveIdx(flat.length - 1) }
  }

  let optionIdx = -1
  const searching = queryKey.length >= 2
  return <section className="space-y-2" aria-label={en ? 'Search Rafeeq' : 'البحث في رفيق'}>
    <form role="search" onSubmit={event => { event.preventDefault(); if (flat.length) choose(flat[Math.min(activeIdx, flat.length - 1)]) }}
      className="rf-search flex items-center gap-2 rounded-2xl border border-line bg-white px-3 shadow-sm dark:border-night-line dark:bg-night-2">
      <Search size={18} aria-hidden="true" className="shrink-0 text-brand dark:text-mint" />
      <input ref={input} type="search" dir={en ? 'ltr' : 'rtl'} autoComplete="off" value={q}
        role="combobox" aria-expanded={searching && flat.length > 0} aria-controls="rfq-search-list" aria-activedescendant={flat.length ? `rfq-search-opt-${Math.min(activeIdx, flat.length - 1)}` : undefined}
        onChange={e => { setQ(e.target.value); setActiveIdx(0) }}
        onFocus={() => setFocused(true)} onBlur={() => setTimeout(() => setFocused(false), 150)}
        onKeyDown={onKeyDown}
        aria-label={en ? 'Search everything in Rafeeq' : 'دوّر في كل رفيق'}
        placeholder={en ? 'Search: service, school, product, station, surah…' : 'خدمة، مدرسة، منتج، محطة، سورة…'}
        className="min-h-12 min-w-0 flex-1 bg-transparent py-2 text-sm font-medium leading-6 outline-none placeholder:text-[13px] placeholder:font-normal" />
      {q && <button type="button" onClick={clear} aria-label={t('clearSearch')} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-slate-600 hover:bg-paper dark:text-slate-300 dark:hover:bg-night"><X size={17} aria-hidden="true" /></button>}
    </form>
    {focused && !searching && !!recentQ.length && <div className="rounded-2xl border border-line bg-white p-2 dark:border-night-line dark:bg-night-2">
      <div className="flex items-center justify-between px-3 pt-1"><p className="text-xs font-extrabold text-slate-500 dark:text-slate-400">{en ? 'Recent searches' : 'آخر ما بحثت عنه'}</p>
        <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => { setRecentQ([]); lsSet('rfq_recent_searches', []) }} className="min-h-11 px-2 text-xs font-bold text-brand dark:text-mint">{en ? 'Clear' : 'مسح'}</button></div>
      <ul>{recentQ.map(term => <li key={term}><button type="button" onMouseDown={e => e.preventDefault()} onClick={() => { setQ(term); input.current?.focus() }} className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-sm hover:bg-paper dark:hover:bg-night"><Search size={14} aria-hidden="true" className="shrink-0 text-slate-400" /><span className="min-w-0 break-words" dir="auto">{term}</span></button></li>)}</ul>
    </div>}
    {searching && <div className="rounded-2xl border border-line bg-white p-2 dark:border-night-line dark:bg-night-2">
      {routeAnswer && <div className="px-1 pb-2"><RouteAnswerCard answer={routeAnswer} onPickCandidate={name => { setQ(name); input.current?.focus() }} /></div>}
      <p role="status" className={results.length || routeAnswer ? 'sr-only' : 'px-3 py-2 text-sm text-slate-600 dark:text-slate-300'}>
        {/* A route answer is an answer: the no-results line under it would contradict it. */}
        {routeAnswer && !results.length ? '' : results.length ? countLine(ranked.length, groups.length, lang) : schoolsLoading ? (en ? 'One moment, loading the school directory…' : 'ثانية واحدة، بيحمّل دليل المدارس…') : schoolsLoadFailed ? (en ? 'School directory could not be loaded. Other results are shown.' : (en?'No results, and the school directory could not be loaded.':'مفيش نتايج، ودليل المدارس ما اتحمّلش.')) : t('noResults')}</p>
      {!!fallback && (fallback.suggestions.length > 0 || fallback.action) && <div className="px-1 pb-2">
        {fallback.suggestions.length > 0 && <>
          <p className="px-2 pb-1 text-xs font-extrabold text-slate-500 dark:text-slate-400">{en ? `Did you mean «${fallback.label || fallback.query}»?` : `تقصد «${fallback.label || fallback.query}»؟`}</p>
          <ul>{fallback.suggestions.map(rec => <li key={rec.id}>
            <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => { setQ(rec.title); setActiveIdx(0); input.current?.focus() }}
              className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-sm hover:bg-paper dark:hover:bg-night">
              <Search size={14} aria-hidden="true" className="shrink-0 text-slate-400" />
              <span className="min-w-0">
                <span className="block break-words font-semibold" dir="auto">{rec.title}</span>
                {rec.subtitle && <span className="block text-xs font-normal text-slate-500 dark:text-slate-400" dir="auto">{rec.subtitle}</span>}
              </span>
            </button>
          </li>)}</ul>
        </>}
        {fallback.action && <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => openPortal(fallback.action.tab)}
          className="mt-1 flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-sm font-bold text-brand dark:text-mint hover:bg-paper dark:hover:bg-night">
          <LayoutGrid size={14} aria-hidden="true" className="shrink-0" />
          {fallback.action.kind === 'nearest-office' ? (en ? 'Nearest office' : 'أقرب مكتب ليك') : (en ? 'Browse all services' : 'تصفح كل الخدمات')}
        </button>}
      </div>}
      {!!results.length && <div id="rfq-search-list" role="listbox" ref={listRef} aria-label={en ? 'Search results' : 'نتائج البحث'} className="max-h-[60vh] overflow-y-auto overscroll-contain">
        {groups.map(g => {
          const Icon = GROUP_ICONS[g.group] || Search
          return <div key={g.group}>
            <p className="flex items-center gap-1.5 px-3 pt-2 text-xs font-extrabold text-slate-500 dark:text-slate-400">
              <Icon size={12} aria-hidden="true" />{searchGroupLabel(g.group, lang)}
              {g.overflow > 0 && <span className="font-bold text-slate-400">· {countOthers(g.overflow, lang)}</span>}
              {g.overflow > 0 && <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => setExpanded(prev => { const next = new Set(prev); next.add(g.group); return next })} className="ms-auto min-h-11 shrink-0 rounded-lg px-2 text-xs font-bold text-brand dark:text-mint">{en ? 'See all results' : 'شوف كل النتائج'}</button>}
            </p>
            <ul>{g.items.map(record => {
              optionIdx++
              const myIdx = optionIdx
              const active = myIdx === activeIdx
              // An office record carries the governorate in its title and the service it serves in its subtitle,
              // so two offices in the same governorate repeat it down the list. Offices print the service first
              // and the governorate under it, the way every other result row reads; the governorate stays when
              // the service line does not already name it.
              const officeRow = g.group === 'offices' && !!record.subtitle
              const primaryLine = officeRow ? record.subtitle : record.title
              const secondaryLine = officeRow ? record.title : record.subtitle
              return <li key={record.id} id={`rfq-search-opt-${myIdx}`} role="option" aria-selected={active}>
                <button type="button" onMouseDown={e => e.preventDefault()} onMouseEnter={() => setActiveIdx(myIdx)} onClick={() => choose(record)}
                  className={'flex min-h-11 w-full items-center justify-between gap-2 rounded-xl ps-3 pr-[60px] py-2 text-start text-sm ' + (active ? 'bg-mint-wash dark:bg-brand/15' : 'hover:bg-paper dark:hover:bg-night')}>
                  <span className="min-w-0">
                    <span className="block break-words font-semibold" dir="auto">{psa(lang, primaryLine)}</span>
                    {!!secondaryLine && !primaryLine.includes(secondaryLine) && <span className="block text-xs font-normal text-slate-500 dark:text-slate-400" dir="auto">{psa(lang, secondaryLine)}</span>}
                  </span>
                </button>
              </li>
            })}</ul>
          </div>
        })}
      </div>}
    </div>}
  </section>
}
