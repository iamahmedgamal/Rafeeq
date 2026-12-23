import io

p = 'src/utils/transportPriceDates.js'
s = io.open(p, encoding='utf-8').read()

# The literal rule the owner asked for: the newest day at or after today, and the newest day held when nothing is at
# or after today.
old_rule_start = "export function openDayFor (days, today = todayCairo()) {"
i = s.index(old_rule_start)
j = s.index("\n}\n", i) + 3
new_rule = """export function openDayFor (days, today = todayCairo()) {
  const list = (days || []).filter(day => day && day.date)
  if (!list.length) return null
  const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)
  const sorted = [...list].sort(byDate)
  // The newest day at or after today. At 00:01 that is today itself, because last night's read wrote today as
  // "tomorrow" - so the section opens on the day the person is standing in with no job moving anything.
  const atOrAfter = sorted.filter(day => day.date >= today)
  if (atOrAfter.length) return atOrAfter[atOrAfter.length - 1]
  // Nothing at or after today: the newest whole day, and failing that the newest day held. A past day that is short
  // is a read that came back thin, and it must not be chosen over a whole one.
  const complete = sorted.filter(day => day.complete)
  return (complete.length ? complete : sorted)[(complete.length ? complete : sorted).length - 1]
}
"""
s = s[:i] + new_rule + s[j:]

# Restore the header-pair fallbacks (they are the file's own data, not a scalar a job has to move).
s = s.replace("""    : { travelDate: '', fetchedAt: '', fetchedFrom: '', fetchedTo: '' }
  // Trains are one set per travel day""", """    : pair(sets.buses).travelDate
      ? pair(sets.buses)
      : { travelDate: '', fetchedAt: '', fetchedFrom: '', fetchedTo: '' }
  // Trains are one set per travel day""", 1)
s = s.replace("""    : { travelDate: '', fetchedAt: '', fetchedFrom: '', fetchedTo: '' }
  return { buses, trains, disagree""", """    : pair(sets.trains).travelDate
      ? pair(sets.trains)
      : { travelDate: '', fetchedAt: '', fetchedFrom: '', fetchedTo: '' }
  return { buses, trains, disagree""", 1)

io.open(p, 'w', encoding='utf-8').write(s)
print('patched')
