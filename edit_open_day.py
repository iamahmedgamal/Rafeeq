import io

p = 'src/utils/transportPriceDates.js'
s = io.open(p, encoding='utf-8').read()

# 1. A named rule for the opening day, decided from the sets at read time.
anchor = "export function priceSets (index, today = todayCairo()) {"
assert s.count(anchor) == 1
rule = """// The day a section opens on, decided at READ time from the sets the file holds - never from a stored scalar that a
// job has to move at midnight. The rule, in order:
//   1. today, when the file holds today: the person opening the app at 00:01 is standing in today, and today's set is
//      already in the file because last night's read wrote it as "tomorrow";
//   2. the nearest complete day after today, when today is missing but a later day has been read;
//   3. the newest complete day held, when nothing at or after today is complete;
//   4. the newest day held, whatever its state.
// Tomorrow is never opened by habit: on 20 Dec 2026 the picker opened on the 21st while the person was standing in the
// 20th, and the day they were in showed nothing (Ahmed's ruling: the default is today).
export function openDayFor (days, today = todayCairo()) {
  const list = (days || []).filter(day => day && day.date)
  if (!list.length) return null
  const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)
  const todaySet = list.find(day => day.date === today)
  if (todaySet) return todaySet
  const after = list.filter(day => day.date > today).sort(byDate)
  const afterComplete = after.filter(day => day.complete)
  if (afterComplete.length) return afterComplete[0]
  if (after.length) return after[0]
  const complete = list.filter(day => day.complete).sort(byDate)
  const pool = complete.length ? complete : [...list].sort(byDate)
  return pool[pool.length - 1]
}

"""
s = s.replace(anchor, rule + anchor, 1)

# 2. Buses: the opening day comes from openDayFor; the stored scalar no longer names a day on the screen.
old_bus = """  const completeBuses = dated.filter(day => day.complete)
  const pool = completeBuses.length ? completeBuses : dated
  // Today opens the section whether it is whole or not: it is the day the person is standing in, and the line under
  // the picker says the numbers move. A day that has passed still has to be whole to be chosen over it.
  const todayBus = dated.find(day => day.date === today)
  const newest = todayBus || (pool.length ? pool.reduce((a, b) => (a.date >= b.date ? a : b)) : null)
  const buses = newest
    ? { travelDate: newest.travelDate, fetchedAt: newest.fetchedAt, fetchedFrom: newest.fetchedFrom, fetchedTo: newest.fetchedTo, readStartedAt: newest.readStartedAt, readFinishedAt: newest.readFinishedAt, complete: newest.complete, state: newest.state, date: newest.date }
    : pair(sets.buses).travelDate
      ? pair(sets.buses)
      : { travelDate: str(meta.travelDateBuses || meta.travelDate), fetchedAt: str(meta.fetchedAtBuses || meta.fetchedAt), fetchedFrom: '', fetchedTo: '' }
"""
assert s.count(old_bus) == 1
new_bus = """  // Today opens the section whether it is whole or not: it is the day the person is standing in, and the line under
  // the picker says the numbers move. A day that has passed still has to be whole to be chosen over it. The rule lives
  // in openDayFor so the day is decided from the file every time the screen is read, not by a job at midnight.
  const newest = openDayFor(dated, today)
  // No sets at all: the screen makes no date claim. A stored scalar used to stand in here, and it could only name the
  // right day if some job moved it first - which is the dependency this replaced (23 Dec 2026).
  const buses = newest
    ? { travelDate: newest.travelDate, fetchedAt: newest.fetchedAt, fetchedFrom: newest.fetchedFrom, fetchedTo: newest.fetchedTo, readStartedAt: newest.readStartedAt, readFinishedAt: newest.readFinishedAt, complete: newest.complete, state: newest.state, date: newest.date }
    : { travelDate: '', fetchedAt: '', fetchedFrom: '', fetchedTo: '' }
"""
s = s.replace(old_bus, new_bus, 1)

# 3. Trains: same rule, same removal of the stored scalar.
old_train = """  const trainDated = trainSets(index).map(day => ({ ...day, state: dayState(day, today) }))
  const trainPick = defaultTrainSet(trainDated, today)
  // Trains never fall back to the scalar pair. An empty pair means "not dated", and the
  // component then makes no date claim rather than an untrue one.
  const trains = trainPick
    ? { travelDate: trainPick.travelDate, fetchedAt: trainPick.fetchedAt, fetchedFrom: trainPick.fetchedFrom, fetchedTo: trainPick.fetchedTo, readStartedAt: trainPick.readStartedAt, readFinishedAt: trainPick.readFinishedAt, complete: trainPick.complete, state: trainPick.state, files: trainPick.files, date: trainPick.date }
    : pair(sets.trains).travelDate
      ? pair(sets.trains)
      : { travelDate: str(meta.travelDateTrains), fetchedAt: str(meta.fetchedAtTrains), fetchedFrom: '', fetchedTo: '' }
"""
assert s.count(old_train) == 1
new_train = """  const trainDated = trainSets(index).map(day => ({ ...day, state: dayState(day, today) }))
  const trainPick = openDayFor(trainDated, today)
  // Trains never fall back to a stored scalar either. An empty pair means "not dated", and the component then makes no
  // date claim rather than an untrue one.
  const trains = trainPick
    ? { travelDate: trainPick.travelDate, fetchedAt: trainPick.fetchedAt, fetchedFrom: trainPick.fetchedFrom, fetchedTo: trainPick.fetchedTo, readStartedAt: trainPick.readStartedAt, readFinishedAt: trainPick.readFinishedAt, complete: trainPick.complete, state: trainPick.state, files: trainPick.files, date: trainPick.date }
    : { travelDate: '', fetchedAt: '', fetchedFrom: '', fetchedTo: '' }
"""
s = s.replace(old_train, new_train, 1)

io.open(p, 'w', encoding='utf-8').write(s)
print('patched')
