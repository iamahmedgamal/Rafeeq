import test from 'node:test'
import assert from 'node:assert/strict'
import { submissionChannel, serviceChannel } from '../src/utils/submissionChannel.js'
import { BUILTIN } from '../src/data/services.js'

// The papers screen of the traffic-fines service carried «حضوري» right above three route chips that each read
// «بتتعمل أونلاين», because the badge was answered by a placeholder route with no text of its own.
test('a service whose routes are online does not wear the in-person badge', () => {
  const route = { id: 'query', online: 'استعلام عن مخالفات رخصة قيادة أونلاين' }
  const service = { id: 'synthetic', online: 'المستندات من المكتب' }
  assert.equal(submissionChannel(service).online, false, 'the service text alone does not claim online')
  assert.equal(submissionChannel(service, route).online, true, 'the route does claim online')
  assert.equal(serviceChannel(service, undefined, [route]).online, true, 'so the badge follows the route')
})

test('a service with no online route keeps the in-person badge', () => {
  const route = { id: 'visit', online: 'الحضور للمكتب بالبطاقة' }
  const service = { id: 'synthetic2', online: 'الحضور للمكتب بالبطاقة' }
  assert.equal(serviceChannel(service, undefined, [route]).online, false)
})

test('a route the person picked wins over the service text', () => {
  const online = { id: 'online', online: 'الطلب أونلاين على البوابة' }
  const office = { id: 'office', online: 'التقديم في المكتب' }
  const service = { id: 'synthetic3', online: 'الطلب أونلاين على البوابة' }
  assert.equal(serviceChannel(service, office, [online, office]).online, false)
})

test('traffic fines is online on its own published text', () => {
  const fines = BUILTIN.find(s => s.id === 'traffic-fines')
  assert.ok(fines, 'traffic-fines is in the catalog')
  assert.equal(serviceChannel(fines, undefined, []).online, true)
})
