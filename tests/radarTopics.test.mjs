import test from 'node:test'
import assert from 'node:assert/strict'
import { groupByTopic, sharedTopics, topicKeyOf, topicLabelOf } from '../src/utils/radarTopics.js'

test('two sources on the same subject and destination group together, in order', () => {
  const items = [
    { id: '1', mode: 'gov', title: 'تجديد جواز السفر' },
    { id: '2', mode: 'gov', title: 'حاجة تانية خالص' },
    { id: '3', mode: 'gov', title: ' تجديد   جواز السفر ' }
  ]
  const groups = groupByTopic(items)
  assert.equal(groups.length, 2)
  assert.deepEqual(groups[0].items.map(i => i.id), ['1', '3'])
  assert.equal(groups[0].label, 'تجديد جواز السفر')
  assert.equal(groups[1].solo, false)
})

test('a shared title under a different destination or area never merges', () => {
  assert.notEqual(topicKeyOf({ mode: 'gov', title: 'تحديث الرسوم' }), topicKeyOf({ mode: 'schools', title: 'تحديث الرسوم' }))
  assert.notEqual(topicKeyOf({ mode: 'gov', title: 'تحديث الرسوم', area: 'الجيزة' }), topicKeyOf({ mode: 'gov', title: 'تحديث الرسوم', area: 'القاهرة' }))
  assert.equal(topicKeyOf({ mode: 'gov', title: 'تحديث الرسوم', area: 'الجيزة' }), topicKeyOf({ mode: 'gov', title: ' تحديث  الرسوم ', area: 'الجيزة' }))
})

test('an item with no subject stays alone and still gets a label', () => {
  assert.equal(topicKeyOf({ mode: 'gov' }), '')
  const groups = groupByTopic([{ id: '1', mode: 'gov' }, { id: '2', mode: 'gov' }])
  assert.equal(groups.length, 2)
  assert.equal(groups[0].solo, true)
  assert.equal(topicLabelOf({ mode: 'gov' }), '')
})

test('only topics with more than one source are shared topics', () => {
  const groups = sharedTopics([{ id: '1', mode: 'tips', title: 't' }, { id: '2', mode: 'tips', title: 't' }, { id: '3', mode: 'tips', title: 'other' }])
  assert.equal(groups.length, 1)
  assert.equal(groups[0].items.length, 2)
})
