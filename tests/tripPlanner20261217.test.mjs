import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { INTERCITY_BUSES, METRO_STATIONS, MICROBUS_HUBS, TRAINS } from '../src/data/transit.js'
import { depMinutes, planTrip, plannerPlaces } from '../src/utils/tripPlanner.js'

const data = { trains: TRAINS, coaches: INTERCITY_BUSES, hubs: MICROBUS_HUBS, metroStations: METRO_STATIONS }

test('Cairo to Sohag shows trains and every recorded coach company', () => {
  const plan = planTrip(data, { from: 'القاهرة', to: 'سوهاج', atMinutes: 600 })
  assert.ok(plan.trains.length >= 10, `trains ${plan.trains.length}`)
  const companies = [...new Set(plan.coaches.map((c) => c.company))]
  assert.ok(companies.some((c) => c.includes('سوبر جيت')), companies.join())
  assert.ok(companies.some((c) => c.includes('بلو باص')), companies.join())
  // Boarding stations of Cairo are recorded by their own names.
  assert.ok(plan.trains.some((t) => t.boardAt === 'رمسيس'))
  // Desired time: exactly one nearest departure at/after it, and it leads.
  const next = plan.trains.filter((t) => t.nextAfterDesired)
  assert.equal(next.length, 1)
  assert.ok(next[0].depAt >= 600)
  assert.equal(plan.trains[0], next[0])
})

test('reverse direction is its own route, never flipped', () => {
  const plan = planTrip(data, { from: 'سوهاج', to: 'القاهرة', atMinutes: 1200 })
  assert.ok(plan.trains.length >= 1)
  assert.ok(plan.trains.every((t) => t.boardAt === 'سوهاج'))
  assert.ok(plan.coaches.length >= 1)
})

test('metro only when both ends are real metro stations', () => {
  const plan = planTrip(data, { from: 'رمسيس', to: 'المعادي' })
  assert.deepEqual(plan.metro, { from: 'الشهداء', to: 'المعادي' })
  assert.equal(planTrip(data, { from: 'القاهرة', to: 'سوهاج' }).metro, null)
})

test('microbus stands carry routes and never a fare', () => {
  const plan = planTrip(data, { from: 'القاهرة', to: 'الإسكندرية' })
  assert.ok(plan.microbus.length >= 1)
  for (const h of plan.microbus) {
    assert.ok(!('fare' in h), 'microbus fare must never reach the planner')
    assert.ok(h.routes.length >= 1)
  }
})

test('unconfirmed departure times sort last and are never guessed', () => {
  assert.equal(depMinutes('غير مؤكد'), null)
  assert.equal(depMinutes('07:00 م'), 19 * 60)
  assert.equal(depMinutes('12:45 ص'), 45)
  const plan = planTrip(data, { from: 'القاهرة', to: 'الإسكندرية', atMinutes: 480 })
  const last = plan.trains[plan.trains.length - 1]
  if (plan.trains.some((t) => t.depAt == null)) assert.equal(last.depAt, null)
})

test('same place or blank asks nothing', () => {
  assert.deepEqual(planTrip(data, { from: 'القاهرة', to: 'القاهرة' }).trains, [])
  assert.deepEqual(planTrip(data, { from: '', to: 'سوهاج' }).coaches, [])
  assert.ok(plannerPlaces(data).includes('سوهاج'))
})

test('planner is wired above the locked section chips', () => {
  const transit = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
  assert.ok(transit.includes('data-testid="trip-planner-entry"'))
  assert.ok(transit.includes("<TripPlanner/>"))
  const planner = readFileSync(new URL('../src/components/TripPlanner.jsx', import.meta.url), 'utf8')
  for (const id of ['planner-trains', 'planner-coaches', 'planner-microbus']) {
    assert.ok(planner.includes(`data-testid="${id}"`), id)
  }
})

test('cross-review: a named station never returns another station of its city', () => {
  const bashteel = planTrip(data, { from: 'بشتيل', to: 'سوهاج', atMinutes: 600 })
  assert.ok(bashteel.trains.length >= 1)
  assert.ok(bashteel.trains.every((t) => t.boardAt === 'بشتيل'))
  assert.equal(bashteel.coaches.length, 0)
  // سيدي جابر is not in the recorded stops; محطة مصر trains must not pose as it.
  assert.equal(planTrip(data, { from: 'سيدي جابر', to: 'القاهرة' }).trains.length, 0)
  // Same-city asks are not a trip.
  assert.equal(planTrip(data, { from: 'القاهرة', to: 'بشتيل' }).trains.length, 0)
})

test('cross-review: exact places only, no prefix or substring matches', () => {
  assert.equal(planTrip(data, { from: 'القاهرة', to: 'المنيا الجديدة' }).trains.length, 0)
  const qena = planTrip(data, { from: 'القاهرة', to: 'قنا' })
  assert.ok(qena.microbus.every((h) => h.routes.every((r) => !r.includes('القناطر'))))
})

test('cross-review: origin time is labelled as such when boarding mid-line', () => {
  const giza = planTrip(data, { from: 'الجيزة', to: 'سوهاج', atMinutes: 600 })
  assert.ok(giza.trains.length >= 1)
  assert.ok(giza.trains.some((t) => t.boardIsOrigin === false))
  // The badge only marks a departure from the boarding station itself.
  assert.ok(giza.trains.every((t) => !t.nextAfterDesired || t.boardIsOrigin))
})

test('cross-review 2: parenthetical endpoint is not torn by the slash split', () => {
  // «القاهرة (عبد المنعم رياض / التحرير)» split on '/' first lost every such
  // Go Bus row from a القاهرة ask and offered torn fragments as places.
  const gouna = planTrip(data, { from: 'القاهرة', to: 'الجونة' })
  assert.ok(gouna.coaches.some((c) => c.company.includes('جو باص')), gouna.coaches.map((c) => c.company).join())
  const places = plannerPlaces(data)
  assert.ok(!places.some((p) => p.endsWith(')') && !p.includes('(')), places.filter((p) => p.includes(')')).join())
  assert.ok(!places.includes('القاهرة (عبد المنعم رياض'))
})

test('cross-review 2: picking «القاهرة (رمسيس)» never widens to بشتيل', () => {
  const plan = planTrip(data, { from: 'القاهرة (رمسيس)', to: 'سوهاج', atMinutes: 600 })
  assert.ok(plan.trains.length >= 1)
  assert.ok(plan.trains.every((t) => t.boardAt !== 'بشتيل'), plan.trains.map((t) => t.boardAt).join())
})

test('cross-review 2: stops starting mid-line do not claim the origin time', () => {
  // 1902 VIP: line «القاهرة ← أسوان», recorded stops begin at الجيزة, so its
  // 12:20 ص is Cairo's departure — labelled «قيام أول الخط», never badged as
  // the nearest Giza departure.
  const giza = planTrip(data, { from: 'الجيزة', to: 'سوهاج', atMinutes: 0 })
  const t1902 = giza.trains.find((t) => t.no === '1902 VIP')
  assert.ok(t1902, '1902 VIP present')
  assert.equal(t1902.boardIsOrigin, false)
  assert.ok(!t1902.nextAfterDesired)
  assert.equal(depMinutes('07:99 م'), null)
  assert.equal(depMinutes('25:00'), null)
})
