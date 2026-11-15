import test from 'node:test'
import assert from 'node:assert/strict'
import { canReplyToTicket, getTicketStatusMeta } from '../src/utils/tickets.js'
import { daysSince, getServiceGovernance, isStaleRecord } from '../src/data/governance.js'

test('canReplyToTicket allows open and answered tickets, blocks closed or null tickets', () => {
  assert.equal(canReplyToTicket({ id: 't1', status: 'open' }), true)
  assert.equal(canReplyToTicket({ id: 't2', status: 'answered' }), true)
  assert.equal(canReplyToTicket({ id: 't3', status: 'closed' }), false)
  assert.equal(canReplyToTicket(null), false)
})

test('getTicketStatusMeta returns Arabic labels and consistent tones', () => {
  assert.deepEqual(getTicketStatusMeta('open'), { label: 'قيد المراجعة', tone: 'gold' })
  assert.deepEqual(getTicketStatusMeta('answered'), { label: 'تم الرد', tone: 'emerald' })
  assert.deepEqual(getTicketStatusMeta('closed'), { label: 'مقفولة', tone: 'neutral' })
  assert.deepEqual(getTicketStatusMeta('unknown'), { label: 'قيد المراجعة', tone: 'gold' })
})

test('governance helpers detect stale records accurately', () => {
  assert.equal(isStaleRecord('2020-01-01', 90), true)
  assert.equal(isStaleRecord(new Date().toISOString().slice(0, 10), 90), false)
  assert.ok(daysSince('2020-01-01') > 90)
  const g = getServiceGovernance('id-card')
  assert.equal(g.status, 'published')
  assert.ok(g.sourceUrl.startsWith('https://'))
})
