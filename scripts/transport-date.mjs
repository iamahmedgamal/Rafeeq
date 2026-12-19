// The day a transport read is for.
//
// Ahmed, 20 Dec 2026, on the transport agent's measurement: sixteen pairs gave 90 trips for today and 186 for
// tomorrow - double. ENR only offers a train that still has seats on sale, so a day read on the day itself has already
// lost every departure that sold out. Every run reads D+1, and each day ends up covered on the day it is read for.
//
// Kept in its own module so a test can read the rule without importing the refresh wrapper, whose body starts a read.

export function cairoTomorrow(now = new Date()) {
  // Noon in Cairo today, plus a day, formatted in Cairo: a fixed hour keeps a DST edge from landing on the day before.
  const noon = new Date(now.toLocaleString('en-US', { timeZone: 'Africa/Cairo' }))
  noon.setHours(12, 0, 0, 0)
  noon.setDate(noon.getDate() + 1)
  return noon.toLocaleDateString('en-CA')
}
