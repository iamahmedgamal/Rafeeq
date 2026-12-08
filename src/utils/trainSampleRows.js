import { trainPricePasses } from './intercityFareRule.js'

// The bundled train sample is a dated read of the railways' own booking portal: one entry per trip date, one row per
// train number, and the fares the portal printed for that day. A dashboard row may replace the price of the train
// number it names, and only that. The times and the route stay the ones the sample recorded, because the dashboard's
// departure and arrival are guidance text, not a booking search.
//
// A replaced price keeps the page and the day it was read from, on the fare itself: a fare printed beside a date it
// was not read on is the one thing this must never produce. A row that cannot name its page and day is not applied at
// all, and the sample fare stays exactly as it was.
const text = value => String(value ?? '').trim()

export function trainCloudRows(rows) {
  return (Array.isArray(rows) ? rows : []).filter(row => row && row.type === 'train' && text(row.no) !== '')
}

export function mergeTrainSample(sampleDates, cloudRows, { today } = {}) {
  const accepted = new Map()
  const rejected = []
  for (const row of trainCloudRows(cloudRows)) {
    if (!text(row.price)) continue
    if (!trainPricePasses(row, { today })) { rejected.push(text(row.no)); continue }
    accepted.set(text(row.no), row)
  }
  const dates = {}
  for (const [date, pairs] of Object.entries(sampleDates || {})) {
    dates[date] = {}
    for (const [pair, rows] of Object.entries(pairs || {})) {
      dates[date][pair] = (Array.isArray(rows) ? rows : []).map(row => {
        const cloud = accepted.get(text(row?.no))
        if (!cloud) return row
        const price = text(cloud.price)
        const read = { date: text(cloud.priceVerifiedAt), source: text(cloud.priceSourceUrl) || text(cloud.contentEdit?.sourceUrl) }
        const klass = text(cloud.trainClass) || text(row.fares?.[0]?.[0])
        const fares = (Array.isArray(row.fares) ? row.fares : []).map(entry => [entry[0], entry[1]])
        const at = fares.findIndex(([label]) => text(label) === klass)
        const next = [fares[at]?.[0] ?? klass, price, read]
        if (at >= 0) fares[at] = next
        else fares.push(next)
        return { ...row, fares }
      })
    }
  }
  return { dates, accepted: [...accepted.keys()], rejected }
}

// The fare as the screen prints it: a number when the portal printed a number, and the printed text when it printed a
// range or a line of classes. Never a formatted NaN, and never a number without its page and day.
export function fareText(fare) {
  const value = text(fare)
  const number = Number(value)
  return value && Number.isFinite(number) && /^\d+(?:\.\d+)?$/.test(value) ? number.toLocaleString('en-US') : value
}
