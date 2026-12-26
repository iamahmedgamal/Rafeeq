// Re-point compatibility headers only; never edit a dated set, baseline, or chunk bytes.
// The scalar names the actual day the section opens, after refreshIndexNotes.
export function alignOpeningHeaders(index) {
  const meta = index?.meta
  const sets = meta?.sets
  if (!sets) throw new Error('Missing transport set headers')
  const busDay = meta.travelDateBuses
  const trainDay = meta.travelDateTrains
  const bus = busDay && index?.buses?.sets?.[busDay]
  const train = trainDay && sets?.trainsByDate?.[trainDay]
  // Fail closed rather than invent dates, times, or files for an unavailable set.
  if (!bus || bus.travelDate !== busDay || !bus.fetchedAt) throw new Error('Opening bus day has no verified held set: ' + busDay)
  if (!train || train.travelDate !== trainDay || !train.fetchedAt || !Array.isArray(train.files) || !train.files.length || train.files.some(f => !f.name || !f.sha256 || !Number.isFinite(f.rows))) {
    throw new Error('Opening train day has no verified held set/files: ' + trainDay)
  }
  const header = (day, own) => ({
    travelDate: day, fetchedAt: own.fetchedAt,
    fetchedFrom: own.fetchedFrom || '', fetchedTo: own.fetchedTo || ''
  })
  sets.buses = header(busDay, bus)
  sets.trains = { ...header(trainDay, train), ...(train.fetchedAtIso ? { fetchedAtIso: train.fetchedAtIso } : {}) }
  index.trains.origins = train.files.map(f => ({ origin: f.originAr || f.origin, file: f.name, rows: f.rows, sha256: f.sha256 }))
  return index
}
