import io

p = 'src/components/LifeTimeline.jsx'
s = io.open(p, encoding='utf-8').read()

anchor = "const cairoDayKey = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })\n"
assert s.count(anchor) == 1, s.count(anchor)

helpers = anchor + """
// The sentences this screen writes itself follow the reader. They are exported and the tests call them, so a check reads
// the line the person actually sees: a source-shaped assertion passed on a build that printed Arabic in English, and it
// broke again every time the line was reworded (final build review, 23 Dec 2026).
export function vaultDocTitle(title, lang = getSavedLang()) {
  return title || englishUiText('مستند في الخزنة', lang)
}

export function vaultDocLine(days, lang = getSavedLang()) {
  if (days < 0) return englishUiText('منتهي الصلاحية — يُنصح بالتجديد', lang)
  return lang === 'en'
    ? `${days} ${days === 1 ? 'day' : 'days'} left`
    : `متبقي ${arabicCount(days, DAY_COUNT, { dropDigitForOneTwo: true })} على الانتهاء`
}

export function nearestMetroLine({ locating = false, station = null, lang = getSavedLang() } = {}) {
  if (locating) return englishUiText('جاري تحديد أقرب محطة...', lang)
  if (station) return lang === 'en' ? `Nearest station: ${station.name} (${station.dKm} km)` : `أقرب محطة: ${station.name} (${station.dKm} كم)`
  return englishUiText('تحديد أقرب محطة مترو لموقعي', lang)
}
"""
s = s.replace(anchor, helpers, 1)

old_title = "            title: d.title || englishUiText('مستند في الخزنة'),\n            sub: days < 0\n              ? englishUiText('منتهي الصلاحية — يُنصح بالتجديد')\n              : getSavedLang() === 'en'\n                ? `${days} ${days === 1 ? 'day' : 'days'} left`\n                : `متبقي ${arabicCount(days, DAY_COUNT, { dropDigitForOneTwo: true })} على الانتهاء`,\n"
assert s.count(old_title) == 1, s.count(old_title)
s = s.replace(old_title, "            title: vaultDocTitle(d.title),\n            sub: vaultDocLine(days),\n", 1)

old_btn = """                <span>{locBusy
                  ? englishUiText('جاري تحديد أقرب محطة...')
                  : nearestMetro
                    ? (getSavedLang() === 'en'
                        ? `Nearest station: ${nearestMetro.name} (${nearestMetro.dKm} km)`
                        : `أقرب محطة: ${nearestMetro.name} (${nearestMetro.dKm} كم)`)
                    : englishUiText('تحديد أقرب محطة مترو لموقعي')}</span>
"""
assert s.count(old_btn) == 1, s.count(old_btn)
s = s.replace(old_btn, "                <span>{nearestMetroLine({ locating: locBusy, station: nearestMetro })}</span>\n", 1)

io.open(p, 'w', encoding='utf-8').write(s)
print('patched')
