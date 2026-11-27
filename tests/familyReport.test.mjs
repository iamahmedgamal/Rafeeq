import test from 'node:test'
import assert from 'node:assert/strict'
import { familyReportHtml } from '../src/utils/familyReport.js'
test('family report escapes text and lists only the member rows', () => {
  const html = familyReportHtml({
    member: { id: 'm1', name: '<img src=x onerror=alert(1)>', birthDate: '2025-01-01', vaccines: ['bcg'], vacMeta: { bcg: { date: '2025-01-05' } } },
    vaccineStages: [{ label: 'بعد الولادة', mandatory: [{ id: 'bcg', name: 'السل' }, { id: 'hep', name: 'الكبد' }], optional: [] }],
    growth: [{ memberId: 'm1', date: '2025-03-01', w: 5.2, h: 58, head: 39 }, { memberId: 'other', date: '2025-03-02', w: 9, h: 70, head: 44 }]
  })
  assert(!html.includes('<img src=x'))
  assert(html.includes('&lt;img'))
  assert(html.includes('2025-01-05') && html.includes('>تم<') && html.includes('>لسه<'))
  assert(html.includes('5.2') && !html.includes('>70<'))
})
